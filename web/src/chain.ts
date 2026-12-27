// Everything that talks to Stellar. Runs in the browser and in Node, so the scripts use it too.
import { Address, Keypair, Networks, TransactionBuilder, contract, rpc } from '@stellar/stellar-sdk';
import type { Vote } from './secret.ts';

const RPC = 'https://soroban-testnet.stellar.org',
  NET = Networks.TESTNET,
  server = new rpc.Server(RPC);
export const XLM = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
export const UNIT = 10_000_000n;
export const receipt = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

/** A chat is named by the public half of its invite key, as Stellar writes it: G… */
export type ChatId = string;
export type Chat = {
  owner: string;
  pot: bigint;
  saved: bigint;
  until: number;
  friends: Uint8Array[];
  started: boolean;
  asks: number;
};
export type State = 'voting' | 'bought' | 'blocked';
export type Ask = {
  price: bigint;
  to: string;
  words: Uint8Array;
  closes: number;
  yes: number;
  no: number;
  replies: number[];
  state: State;
};
export type Want = { price: bigint; to: string; words: Uint8Array; seconds: number };
export type Done<T> = { value: T; hash: string; fee: number; instructions: number };

/** A brand-new wallet with free test money. Votes are always posted by one of these, never by a friend. */
export async function stranger(): Promise<Keypair> {
  const k = Keypair.random();
  for (let go = 0; ; go++) {
    const r = await fetch(`https://friendbot.stellar.org?addr=${k.publicKey()}`).catch(() => undefined);
    if (r?.ok) return k;
    if (go === 3) throw new Error('The free test-money tap is busy. Try again in a minute.');
    await new Promise((r) => setTimeout(r, 1500 * (go + 1)));
  }
}

/** The SDK says "Account not found" for any hiccup while it looks a wallet up, so that one is worth another go too. */
const offline = (e: unknown) =>
  /fetch|network|timeout|load failed|account not found|status code (429|5\d\d)/i.test(
    String((e as Error)?.message ?? e),
  );
/** Wi-Fi drops and Stellar gets busy. Ask again before bothering anyone. Safe to repeat: Stellar takes a transaction once. */
async function patiently<T>(job: () => Promise<T>): Promise<T> {
  for (let go = 1; ; go++) {
    try {
      return await job();
    } catch (e) {
      if (go === 5 || !offline(e)) throw e;
      await new Promise((r) => setTimeout(r, 700 * go));
    }
  }
}

export function explain(e: unknown): string {
  const text = String((e as Error)?.message ?? e);
  return offline(e) ? 'Stellar did not answer. Try again.' : text.split('\n')[0].slice(0, 160);
}

/** Seconds by Stellar's clock, because the one on somebody's laptop can be minutes out. */
let drift = 0;
export const clock = (): number => Date.now() / 1000 + drift;
const setClock = (stellar: number): void => {
  const d = stellar - Date.now() / 1000;
  drift = Math.abs(d) > 20 ? d : 0;
};
export const syncClock = async (): Promise<void> =>
  setClock(Number((await patiently(() => server.getLatestLedger())).closeTime));

const raw = (chat: ChatId) => Keypair.fromPublicKey(chat).rawPublicKey();
const wanted = (w: Want) => ({ ...w, seconds: BigInt(w.seconds) });
const tidyChat = (c: any): Chat => ({
  owner: c.owner,
  pot: c.pot,
  saved: c.saved,
  until: Number(c.until),
  friends: c.friends.map((f: Uint8Array) => new Uint8Array(f)),
  started: !!c.group,
  asks: c.asks,
});
const tidyAsk = (a: any): Ask => ({
  ...a,
  words: new Uint8Array(a.words),
  closes: Number(a.closes),
  state: (['voting', 'bought', 'blocked'] as const)[Number(a.state)],
});

export class ChatSaidNo {
  id: string;
  private spec?: Promise<contract.Spec>;
  constructor(id: string) {
    this.id = id;
  }

  /** The contract describes itself. Ask once, then reuse that for every wallet. */
  private async client(as?: Keypair): Promise<any> {
    const base = { contractId: this.id, rpcUrl: RPC, networkPassphrase: NET };
    this.spec ??= contract.Client.from(base).then((c) => c.spec);
    this.spec.catch(() => {
      this.spec = undefined;
    });
    return new contract.Client(await this.spec, {
      ...base,
      ...(as && {
        publicKey: as.publicKey(),
        signTransaction: async (xdr: string) => {
          const tx = TransactionBuilder.fromXDR(xdr, NET);
          tx.sign(as);
          return { signedTxXdr: tx.toXDR(), signerAddress: as.publicKey() };
        },
      }),
    });
  }
  private async read<T>(name: string, args: object): Promise<T> {
    const r = (await patiently(async () => (await this.client())[name](args))).result;
    return r?.unwrap ? r.unwrap() : r;
  }
  /** Try it for free first, so a refusal costs nothing, then post it and wait until Stellar has it.
   *  If two votes land at the same moment one of them fails, so look again and post it once more. */
  private async send<T>(as: Keypair, name: string, args: object, tries = 3): Promise<Done<T>> {
    const tx = await patiently(async () => (await this.client(as))[name](args));
    tx.result?.unwrap?.();
    await tx.sign();
    const sent = await patiently(async () => {
      const s = await server.sendTransaction(tx.signed);
      if (s.status === 'TRY_AGAIN_LATER') throw new Error('The network is busy');
      return s;
    });
    if (sent.status === 'ERROR') throw new Error('Stellar would not take that. Try again.');
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 600));
      const got = await patiently(() => server.getTransaction(sent.hash));
      if (got.status === rpc.Api.GetTransactionStatus.NOT_FOUND) continue;
      if (got.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
        if (tries > 1) return this.send(as, name, args, tries - 1);
        throw new Error('Stellar is very busy right now. Try again.');
      }
      setClock(Number(got.latestLedgerCloseTime));
      const out = tx.options.parseResultXdr(got.returnValue);
      return {
        value: out?.unwrap ? out.unwrap() : out,
        hash: sent.hash,
        fee: Number(got.resultXdr.feeCharged) / 1e7,
        instructions: tx.simulationData.transactionData.resources.instructions,
      };
    }
    throw new Error('Stellar did not answer. Try again.');
  }

  open(owner: Keypair, chat: ChatId, name: Uint8Array, until: number) {
    return this.send<void>(owner, 'open', {
      owner: owner.publicKey(),
      token: XLM,
      chat: raw(chat),
      name,
      until: BigInt(until),
    });
  }
  openAgain(
    owner: Keypair,
    chat: ChatId,
    names: Uint8Array[],
    until: number,
    friends: Uint8Array[],
    amount: bigint,
    first: Want,
  ) {
    return this.send<void>(owner, 'open_again', {
      owner: owner.publicKey(),
      token: XLM,
      chat: raw(chat),
      names,
      until: BigInt(until),
      friends,
      amount,
      first: wanted(first),
    });
  }
  join(poster: Keypair, invite: Keypair, friend: Uint8Array, name: Uint8Array) {
    const chat = invite.rawPublicKey(),
      message = new Uint8Array([
        ...new TextEncoder().encode('chat-said-no:join'),
        ...new Address(this.id).toScVal().toXDR(),
        ...chat,
        ...friend,
        ...name,
      ]);
    return this.send<number>(poster, 'join', {
      chat,
      friend,
      name,
      invited: new Uint8Array(invite.sign(message as any)),
    });
  }
  start(owner: Keypair, chat: ChatId) {
    return this.send<void>(owner, 'start', { chat: raw(chat) });
  }
  topUp(from: Keypair, chat: ChatId, amount: bigint) {
    return this.send<bigint>(from, 'top_up', { chat: raw(chat), from: from.publicKey(), amount });
  }
  ask(owner: Keypair, chat: ChatId, want: Want) {
    return this.send<number>(owner, 'ask', { chat: raw(chat), want: wanted(want) });
  }
  async vote(poster: Keypair, chat: ChatId, ask: number, ...ballots: Vote[]): Promise<Done<Ask>> {
    const r = await this.send<any>(poster, 'vote_together', { chat: raw(chat), ask, ballots });
    return { ...r, value: tidyAsk(r.value) };
  }
  async timeUp(poster: Keypair, chat: ChatId, ask: number): Promise<Done<Ask>> {
    const r = await this.send<any>(poster, 'time_up', { chat: raw(chat), ask });
    return { ...r, value: tidyAsk(r.value) };
  }
  takeHome(owner: Keypair, chat: ChatId) {
    return this.send<bigint>(owner, 'take_home', { chat: raw(chat) });
  }

  async chat(chat: ChatId): Promise<Chat> {
    return tidyChat(await this.read('chat', { chat: raw(chat) }));
  }
  /** Everyone's locked names: the owner first, then friends in the order they joined. */
  async names(chat: ChatId): Promise<Uint8Array[]> {
    return (await this.read<Uint8Array[]>('names', { chat: raw(chat) })).map((n) => new Uint8Array(n));
  }
  async asked(chat: ChatId, ask: number): Promise<Ask> {
    return tidyAsk(await this.read('asked', { chat: raw(chat), ask }));
  }
  /** The number a vote is tied to. Same sum as the contract's `scope`, done here to save a trip. */
  async scope(chat: ChatId, ask: number): Promise<Uint8Array> {
    const n = new Uint8Array(4);
    new DataView(n.buffer).setUint32(0, ask);
    const h = new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        new Uint8Array([...new Address(this.id).toScVal().toXDR(), ...raw(chat), ...n]),
      ),
    );
    return new Uint8Array([0, ...h.slice(0, 31)]);
  }
  async scopeOnStellar(chat: ChatId, ask: number): Promise<Uint8Array> {
    return new Uint8Array(await this.read<Uint8Array>('scope', { chat: raw(chat), ask }));
  }
}

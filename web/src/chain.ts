// Everything that talks to Stellar. Runs in the browser and in Node, so the scripts use it too.
import { Address, Keypair, Networks, TransactionBuilder, contract, rpc } from '@stellar/stellar-sdk';
import type { Vote } from './secret.ts';

const RPC = 'https://soroban-testnet.stellar.org', NET = Networks.TESTNET, server = new rpc.Server(RPC);
export const XLM = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
export const UNIT = 10_000_000n;
export const receipt = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

export type Chat = { owner: string; pot: bigint; saved: bigint; until: number; friends: Uint8Array[]; started: boolean; asks: number[] };
export type State = 'voting' | 'bought' | 'blocked';
export type Ask = { chat: number; price: bigint; to: string; words: Uint8Array; closes: number; yes: number; no: number; replies: number[]; state: State };
export type Want = { price: bigint; to: string; words: Uint8Array; seconds: number };
export type Done<T> = { value: T; hash: string; fee: number; instructions: number };

/** A brand-new wallet with free test money. Votes are always posted by one of these, never by a friend. */
export async function stranger(): Promise<Keypair> {
  const k = Keypair.random();
  for (let go = 0; ; go++) {
    const r = await fetch(`https://friendbot.stellar.org?addr=${k.publicKey()}`).catch(() => undefined);
    if (r?.ok) return k;
    if (go === 3) throw new Error('The free test-money tap is busy. Try again in a minute.');
    await new Promise(r => setTimeout(r, 1500 * (go + 1)));
  }
}

export function explain(e: unknown): string {
  const text = String((e as Error)?.message ?? e);
  return /fetch|network|timeout|load failed/i.test(text) ? 'Stellar did not answer. Try again.' : text.split('\n')[0].slice(0, 160);
}

const wanted = (w: Want) => ({ ...w, seconds: BigInt(w.seconds) });
const tidyChat = (c: any): Chat => ({ owner: c.owner, pot: c.pot, saved: c.saved, until: Number(c.until), friends: c.friends.map((f: Uint8Array) => new Uint8Array(f)), started: !!c.group, asks: c.asks });
const tidyAsk = (a: any): Ask => ({ ...a, words: new Uint8Array(a.words), closes: Number(a.closes), state: (['voting', 'bought', 'blocked'] as const)[Number(a.state)] });

export class ChatSaidNo {
  id: string;
  private spec?: Promise<contract.Spec>;
  constructor(id: string) { this.id = id; }

  /** The contract describes itself. Ask once, then reuse that for every wallet. */
  private async client(as?: Keypair): Promise<any> {
    const base = { contractId: this.id, rpcUrl: RPC, networkPassphrase: NET };
    this.spec ??= contract.Client.from(base).then(c => c.spec);
    this.spec.catch(() => { this.spec = undefined; });
    return new contract.Client(await this.spec, { ...base, ...(as && { publicKey: as.publicKey(), signTransaction: async (xdr: string) => { const tx = TransactionBuilder.fromXDR(xdr, NET); tx.sign(as); return { signedTxXdr: tx.toXDR(), signerAddress: as.publicKey() }; } }) });
  }
  private async read<T>(name: string, args: object): Promise<T> {
    const r = (await (await this.client())[name](args)).result;
    return r?.unwrap ? r.unwrap() : r;
  }
  /** Try it for free first, so a refusal costs nothing, then post it and wait until Stellar has it. */
  private async send<T>(as: Keypair, name: string, args: object): Promise<Done<T>> {
    const tx = await (await this.client(as))[name](args);
    tx.result?.unwrap?.();
    await tx.sign();
    const sent = await server.sendTransaction(tx.signed);
    if (sent.status === 'ERROR') throw new Error('Stellar would not take that. Try again.');
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 600));
      const got = await server.getTransaction(sent.hash);
      if (got.status === rpc.Api.GetTransactionStatus.NOT_FOUND) continue;
      if (got.status !== rpc.Api.GetTransactionStatus.SUCCESS) throw new Error('Someone else’s vote landed at the same moment. Try again.');
      const out = tx.options.parseResultXdr(got.returnValue);
      return { value: out?.unwrap ? out.unwrap() : out, hash: sent.hash, fee: Number(got.resultXdr.feeCharged) / 1e7, instructions: tx.simulationData.transactionData.resources.instructions };
    }
    throw new Error('Stellar did not answer. Try again.');
  }

  open(owner: Keypair, invite: Keypair, until: number) { return this.send<number>(owner, 'open', { owner: owner.publicKey(), token: XLM, invite: invite.rawPublicKey(), until: BigInt(until) }); }
  openAgain(owner: Keypair, invite: Keypair, until: number, friends: Uint8Array[], amount: bigint, first: Want) { return this.send<number>(owner, 'open_again', { first: wanted(first), owner: owner.publicKey(), token: XLM, invite: invite.rawPublicKey(), until: BigInt(until), friends, amount }); }
  join(poster: Keypair, chat: number, friend: Uint8Array, invite: Keypair) {
    const n = new DataView(new ArrayBuffer(4));
    n.setUint32(0, chat);
    const message = new Uint8Array([...new TextEncoder().encode('chat-said-no:join'), ...new Address(this.id).toScVal().toXDR(), ...new Uint8Array(n.buffer), ...friend]);
    return this.send<number>(poster, 'join', { chat, friend, invited: new Uint8Array(invite.sign(message as any)) });
  }
  start(owner: Keypair, chat: number) { return this.send<void>(owner, 'start', { chat }); }
  topUp(from: Keypair, chat: number, amount: bigint) { return this.send<bigint>(from, 'top_up', { chat, from: from.publicKey(), amount }); }
  ask(owner: Keypair, chat: number, want: Want) { return this.send<number>(owner, 'ask', { chat, want: wanted(want) }); }
  async vote(poster: Keypair, ask: number, ...ballots: Vote[]): Promise<Done<Ask>> { const r = await this.send<any>(poster, 'vote_together', { ask, ballots }); return { ...r, value: tidyAsk(r.value) }; }
  async timeUp(poster: Keypair, ask: number): Promise<Done<Ask>> { const r = await this.send<any>(poster, 'time_up', { ask }); return { ...r, value: tidyAsk(r.value) }; }
  takeHome(owner: Keypair, chat: number) { return this.send<bigint>(owner, 'take_home', { chat }); }

  async chat(id: number): Promise<Chat> { return tidyChat(await this.read('chat', { id })); }
  async asked(id: number): Promise<Ask> { return tidyAsk(await this.read('asked', { id })); }
  async scope(ask: number): Promise<Uint8Array> { return new Uint8Array(await this.read<Uint8Array>('scope', { ask })); }
}

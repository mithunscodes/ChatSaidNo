// The secret half: a friend's private identity, their vote, and words only the chat can read.
import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { generateProof } from '@semaphore-protocol/proof';

export type Files = { wasm: string; zkey: string };
export type Vote = {
  yes: boolean;
  reply: number;
  tag: Uint8Array;
  proof: { a: Uint8Array; b: Uint8Array; c: Uint8Array };
};
const DEPTH = 4; // up to 16 friends

export const bytes = (n: bigint | string): Uint8Array =>
  Uint8Array.from(BigInt(n).toString(16).padStart(64, '0').match(/../g)!, (h) => parseInt(h, 16));
export const number = (b: Uint8Array): bigint =>
  BigInt('0x' + [...b].map((x) => x.toString(16).padStart(2, '0')).join(''));
const glue = (...n: (bigint | string)[]) => new Uint8Array(n.flatMap((v) => [...bytes(v)]));

/** A friend. `secret` never leaves this device; `code` is public and says only that they are in the chat. */
export type Friend = { secret: string; code: Uint8Array };
export function newFriend(secret = crypto.randomUUID() + crypto.randomUUID()): Friend {
  return { secret, code: bytes(new Identity(secret).commitment) };
}

/** Make a vote that proves "I am one of these friends" and nothing else. Takes a moment. */
export async function secretVote(
  me: Friend,
  friends: Uint8Array[],
  scope: Uint8Array,
  yes: boolean,
  reply: number,
  files: Files,
): Promise<Vote> {
  const group = new Group(friends.map(number));
  const p = await generateProof(new Identity(me.secret), group, reply * 2 + (yes ? 1 : 0), number(scope), DEPTH, files);
  const [a0, a1, b0, b1, b2, b3, c0, c1] = p.points;
  return { yes, reply, tag: bytes(p.nullifier), proof: { a: glue(a0, a1), b: glue(b0, b1, b2, b3), c: glue(c0, c1) } };
}

// Purchases and names are posted on a public network, so they are locked with the invite key.
const lock = async (invite: Uint8Array) =>
  crypto.subtle.importKey(
    'raw',
    await crypto.subtle.digest(
      'SHA-256',
      new Uint8Array([...new TextEncoder().encode('chat-said-no:words'), ...invite]),
    ),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );
/** `size` pads it with spaces, so the length gives nothing away. */
export async function hide(words: object, invite: Uint8Array, size = 0): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12)),
    text = new TextEncoder().encode(JSON.stringify(words)),
    padded = new Uint8Array(Math.max(size, text.length)).fill(32);
  padded.set(text);
  return new Uint8Array([
    ...iv,
    ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(invite), padded)),
  ]);
}
export async function unhide<T>(hidden: Uint8Array, invite: Uint8Array): Promise<T | undefined> {
  try {
    return JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hidden.slice(0, 12) }, await lock(invite), hidden.slice(12)),
      ),
    );
  } catch {
    return undefined;
  }
}

export const NAME_LENGTH = 20;
export const hideName = (name: string, invite: Uint8Array): Promise<Uint8Array> =>
  hide({ name: tidyName(name) }, invite, 96);
const UNSEEN = '\\p{C}\\p{Z}\\u115f\\u1160\\u2800\\u3164\\uffa0';
/** Letters you cannot see are removed, so nobody can hide behind a blank name. The two joiners stay,
 *  because names in many Indian scripts need them, but a name made only of those is still blank. */
const tidyName = (n: string): string =>
  new RegExp(`[^${UNSEEN}]`, 'u').test(n)
    ? n
        .replace(new RegExp(`(?:(?![\\u200c\\u200d])[${UNSEEN}])+`, 'gu'), ' ')
        .trim()
        .slice(0, NAME_LENGTH)
    : '';
export async function readName(hidden: Uint8Array, invite: Uint8Array): Promise<string> {
  const n = (await unhide<{ name?: unknown }>(hidden, invite))?.name;
  return (typeof n === 'string' && tidyName(n)) || 'No name';
}

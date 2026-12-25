// The secret half: a friend's private identity, their vote, and words only the chat can read.
import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { generateProof } from '@semaphore-protocol/proof';

export type Files = { wasm: string; zkey: string };
export type Vote = { yes: boolean; reply: number; tag: Uint8Array; proof: { a: Uint8Array; b: Uint8Array; c: Uint8Array } };
const DEPTH = 4; // up to 16 friends

export const bytes = (n: bigint | string): Uint8Array => Uint8Array.from(BigInt(n).toString(16).padStart(64, '0').match(/../g)!, h => parseInt(h, 16));
export const number = (b: Uint8Array): bigint => BigInt('0x' + [...b].map(x => x.toString(16).padStart(2, '0')).join(''));
const glue = (...n: (bigint | string)[]) => new Uint8Array(n.flatMap(v => [...bytes(v)]));

/** A friend. `secret` never leaves this device; `code` is public and says only that they are in the chat. */
export type Friend = { secret: string; code: Uint8Array };
export function newFriend(secret = crypto.randomUUID() + crypto.randomUUID()): Friend {
  return { secret, code: bytes(new Identity(secret).commitment) };
}

/** Make a vote that proves "I am one of these friends" and nothing else. Takes a moment. */
export async function secretVote(me: Friend, friends: Uint8Array[], scope: Uint8Array, yes: boolean, reply: number, files: Files): Promise<Vote> {
  const group = new Group(friends.map(number));
  const p = await generateProof(new Identity(me.secret), group, reply * 2 + (yes ? 1 : 0), number(scope), DEPTH, files);
  const [a0, a1, b0, b1, b2, b3, c0, c1] = p.points;
  return { yes, reply, tag: bytes(p.nullifier), proof: { a: glue(a0, a1), b: glue(b0, b1, b2, b3), c: glue(c0, c1) } };
}

// Purchases are posted on a public network, so what you want and why is locked with the invite key.
const lock = async (invite: Uint8Array) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new Uint8Array([...new TextEncoder().encode('chat-said-no:words'), ...invite])), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function hide(words: object, invite: Uint8Array): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(invite), new TextEncoder().encode(JSON.stringify(words))))]);
}
export async function unhide<T>(hidden: Uint8Array, invite: Uint8Array): Promise<T | undefined> {
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hidden.slice(0, 12) }, await lock(invite), hidden.slice(12)))); } catch { return undefined; }
}

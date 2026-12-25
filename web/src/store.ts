// What this device remembers. Secrets stay here: your wallet, or who you are in a friend's chat.
import address from './address.json';
export type Mine = {
  invite: string;
  owner?: string;
  shop?: string;
  friend?: string;
  pretend?: string[];
  voted?: Record<number, boolean>;
  nudged?: Record<number, string[]>;
};
const mark = `csn.${address.contract.slice(-6)}.`,
  key = (chat: string) => mark + chat; // chats belong to one contract
export const load = (chat: string): Mine | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key(chat))!) ?? undefined;
  } catch {
    return undefined;
  }
};
export const keep = (chat: string, m: Mine): Mine => {
  try {
    localStorage.setItem(key(chat), JSON.stringify(m));
  } catch {
    /* private window: the chat still works until it is closed */
  }
  return m;
};
export const mineList = (): string[] =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith(mark))
    .map((k) => k.slice(mark.length));
export const myName = (n?: string): string => {
  try {
    if (n) localStorage.setItem('csn.name', n);
    return localStorage.getItem('csn.name') ?? '';
  } catch {
    return n ?? '';
  }
};

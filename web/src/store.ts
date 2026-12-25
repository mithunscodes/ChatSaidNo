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
  at?: number;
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
    m.at ??= Date.now();
    localStorage.setItem(key(chat), JSON.stringify(m));
  } catch {
    /* private window: the chat still works until it is closed */
  }
  return m;
};
/** Your chats on this device, newest first. */
export const mineList = (): { chat: string; mine: Mine }[] =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith(mark))
    .flatMap((k) => {
      const chat = k.slice(mark.length),
        mine = load(chat);
      return mine ? [{ chat, mine }] : [];
    })
    .sort((x, y) => (y.mine.at ?? 0) - (x.mine.at ?? 0));
export const myName = (n?: string): string => {
  try {
    if (n) localStorage.setItem('csn.name', n);
    return localStorage.getItem('csn.name') ?? '';
  } catch {
    return n ?? '';
  }
};

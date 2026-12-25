// What this device remembers. Secrets stay here: your wallet, or who you are in a friend's chat.
export type Mine = { invite: string; owner?: string; shop?: string; friend?: string; pretend?: string[]; voted?: Record<number, boolean> };
const key = (chat: string) => `csn.${chat}`;
export const load = (chat: string): Mine | undefined => { try { return JSON.parse(localStorage.getItem(key(chat))!) ?? undefined; } catch { return undefined; } };
export const keep = (chat: string, m: Mine): Mine => { try { localStorage.setItem(key(chat), JSON.stringify(m)); } catch { /* private window: the chat still works until it is closed */ } return m; };
export const mineList = (): string[] => Object.keys(localStorage).filter(k => k.startsWith('csn.G')).map(k => k.slice(4));

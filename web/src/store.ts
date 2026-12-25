// What this device remembers. Secrets stay here: your wallet, or who you are in a friend's chat.
export type Mine = { invite: string; owner?: string; shop?: string; friend?: string; pretend?: string[]; voted?: Record<number, boolean> };
const key = (chat: number) => `csn.${chat}`;
export const load = (chat: number): Mine | undefined => { try { return JSON.parse(localStorage.getItem(key(chat))!) ?? undefined; } catch { return undefined; } };
export const keep = (chat: number, m: Mine): Mine => { try { localStorage.setItem(key(chat), JSON.stringify(m)); } catch { /* private window: the chat still works until it is closed */ } return m; };
export const mineList = (): number[] => Object.keys(localStorage).filter(k => /^csn\.\d+$/.test(k)).map(k => +k.slice(4)).sort((a, b) => b - a);

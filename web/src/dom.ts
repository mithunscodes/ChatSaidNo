export const $ = <T extends HTMLElement>(q: string, in_: ParentNode = document) => in_.querySelector<T>(q)!;
/** Text from people is always text, never markup. */
export const safe = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 250) : ms));
export const money = (n: number) => n.toLocaleString('en');

/** The chat itself: bubbles that type before they talk, and one very large stamp. */
export class ChatView {
  readonly list: HTMLElement;
  constructor(list: HTMLElement) { this.list = list; new ResizeObserver(() => this.down()).observe(list); }
  private down(): void { this.list.scrollTo({ top: this.list.scrollHeight }); }
  private add(html: string, kind: string): HTMLElement {
    const li = document.createElement('li');
    li.className = kind;
    li.innerHTML = html;
    this.list.append(li);
    this.list.scrollTo({ top: this.list.scrollHeight, behavior: 'smooth' });
    return li;
  }
  /** `who` is shown for ordinary messages. Votes have nobody's name, because nobody knows. */
  say(text: string, who = '', kind = 'them', face = ''): HTMLElement {
    return this.add(`${face ? `<i class="face" style="--c:${face}">${safe(who[0] ?? '?')}</i>` : ''}<div class="bubble">${who ? `<b>${safe(who)}</b>` : ''}<span>${safe(text)}</span></div>`, kind);
  }
  async type(text: string, who: string, face: string, ms = 900): Promise<HTMLElement> {
    const dots = this.add(`<i class="face" style="--c:${face}">${safe(who[0])}</i><div class="bubble dots"><s></s><s></s><s></s></div>`, 'them');
    await wait(ms);
    dots.remove();
    return this.say(text, who, 'them', face);
  }
  secret(text: string, yes: boolean): HTMLElement {
    return this.add(`<i class="face hidden">?</i><div class="bubble"><b>Someone</b><span>${safe(text)}</span><em class="${yes ? 'yes' : 'no'}">${yes ? 'Yes' : 'No'}</em></div>`, 'them secret');
  }
  card(html: string): HTMLElement { return this.add(html, 'card-row'); }
  note(text: string): HTMLElement { return this.add(safe(text), 'note'); }
  clear(): void { this.list.innerHTML = ''; }
}

export function stamp(root: HTMLElement, big: string, under: string, good: boolean): HTMLElement {
  const el = document.createElement('div');
  el.className = `stamp ${good ? 'good' : 'bad'}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<strong>${big.split(' ').map(w => `<span>${safe(w)}</span>`).join(' ')}</strong><p>${safe(under)}</p>`;
  root.append(el);
  root.classList.remove('shake');
  void root.offsetWidth;
  if (!good) root.classList.add('shake');
  return el;
}

import { explain } from './chain.ts';
import { relabel } from './buttons.ts';
import { face, icon, nobody } from './doodles.ts';
import { logo, pointed, scratchedOut, verdict } from './pen.ts';
import { NAME_LENGTH } from './secret.ts';
import { chime, slam, soundLabel, squeak, wake } from './sound.ts';
import { myName } from './store.ts';

export const $ = <T extends HTMLElement>(q: string, in_: ParentNode = document) => in_.querySelector<T>(q)!;
/** Text from people is always text, never markup. */
export const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const wait = (ms: number) =>
  new Promise<void>((r) =>
    setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 250) : ms),
  );
export const money = (n: number) => n.toLocaleString('en');

/** The frame every screen shares: who is here, one pinned line, the talk, and a place to answer. */
export const frame = (who: string, pin: string) =>
  `<main class="chat" id="chat"><header class="top"><div><h1><a href="#/" aria-label="Chat Said No">${logo}</a></h1><p id="who">${who}</p></div><nav><button id="how">${icon('ask')}How it works</button><a href="#/new">${icon('add')}<span class="wide-only">New chat</span></a><button id="mute">${soundLabel()}</button></nav></header>
    <div class="pin" id="pin">${pin}</div><ol class="talk" id="talk" aria-live="polite"></ol><div class="tray" id="tray"></div></main>`;

export type Thing = { item: string; excuse: string; face: string };

/** What is being voted on and how it is going, right above the buttons. */
export const stake = (t: Thing, price: string, now: string, small: string) =>
  `<p class="stake"><i>${safe(t.face)}</i><span><b>${safe(t.item)} for ${price}?</b> ${now}<small>${small}</small></span></p>`;

/** The talk itself. Messages in a row from one person sit together, as they do in any chat. */
export class ChatView {
  readonly list: HTMLElement;
  private last = '';
  constructor(list: HTMLElement) {
    this.list = list;
    new ResizeObserver(() => this.down()).observe(list);
  }
  private down(): void {
    this.list.scrollTo({ top: this.list.scrollHeight });
  }
  private add(html: string, kind = ''): HTMLElement {
    const li = document.createElement('li');
    li.className = kind;
    li.innerHTML = html;
    this.list.append(li);
    this.list.scrollTo({ top: this.list.scrollHeight, behavior: 'smooth' });
    return li;
  }
  /** `who` stays out of the way when they were the last to talk. */
  private from(who: string, inside: string, kind = '', sad = false): HTMLElement {
    const more = who === this.last;
    this.last = who;
    const name = more ? '' : `<b class="who" data-who="${safe(who)}">${safe(who)}</b>`;
    return this.add(
      `${more ? '' : face(who, sad)}<div class="bubble">${name}${inside}</div>`,
      `them ${kind}${more ? ' more' : ''}`,
    );
  }
  say(text: string, who: string, sad = false): HTMLElement {
    // An emoji on its own is a sticker, not a sentence.
    const alone = /^\p{Extended_Pictographic}\uFE0F?$/u.test(text);
    return this.from(who, `<span>${safe(text)}</span>`, alone ? 'alone' : '', sad);
  }
  mine(text: string): HTMLElement {
    this.last = '';
    return this.add(`<div class="bubble"><span>${safe(text)}</span></div>`, 'mine');
  }
  async type(text: string, who: string, ms = 900, sad = false): Promise<HTMLElement> {
    const before = this.last,
      dots = this.from(who, '<span class="dots"><s></s><s></s><s></s></span>', '', sad);
    await wait(ms);
    dots.remove();
    this.last = before;
    return this.say(text, who, sad);
  }
  /** Friends react faster than they type. */
  react(to: HTMLElement, emoji: string): void {
    const at = to.querySelector('.bubble')!;
    let tag = at.querySelector('.react');
    if (!tag) {
      tag = document.createElement('i');
      tag.className = 'react';
      at.append(tag);
    }
    tag.textContent += emoji;
    this.down();
  }
  /** A vote. There is a face and a name on it, but nobody gets to see them. */
  secret(text: string, yes: boolean): HTMLElement {
    this.last = '';
    return this.add(
      `${nobody()}<div class="bubble"><b class="who">${scratchedOut()}<span class="sr">Someone</span></b><span>${safe(text)}</span> <em class="${yes ? 'yes' : 'no'}">${yes ? 'yes' : 'no'}</em></div>`,
      'them secret',
    );
  }
  /** Leave `who` out when it is you: your own messages sit on the right, with no name. */
  want(who: string | undefined, t: Thing, price: string): HTMLElement {
    const inside = `<span class="pic">${safe(t.face)}</span><span><b>${safe(t.item)}, <span class="price">${price}</span></b>${t.excuse ? `<br>${safe(t.excuse)}` : ''}</span>`;
    if (who) return this.from(who, inside, 'want');
    this.last = '';
    return this.add(`<div class="bubble">${inside}</div>`, 'mine want');
  }
  /** Somebody circles the price on it. */
  point(at: HTMLElement): void {
    at.querySelector('.price')!.insertAdjacentHTML('beforeend', pointed);
  }
  /** The same picture again, with the answer written on it. */
  answer(t: Thing, yes: boolean, under: string): HTMLElement {
    this.last = '';
    return this.add(
      `<div class="bubble"><span class="pic">${safe(t.face)}${verdict(yes)}</span><span>${safe(under)}</span></div>`,
      'want marked',
    );
  }
  note(text: string): HTMLElement {
    return this.aside(safe(text));
  }
  joined(name: string): HTMLElement {
    return this.aside(`${name === 'You' ? '' : face(name)}${safe(name)} joined`);
  }
  /** Like a note, for our own markup only. Never pass it anything a person typed. */
  aside(html: string): HTMLElement {
    this.last = '';
    return this.add(`<div>${html}</div>`, 'note');
  }
}

/** The chat loses it. */
function rain(root: HTMLElement, what: string[]): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sky = document.createElement('div');
  sky.className = 'rain';
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = Array.from({ length: 34 }, (_, i) => {
    const r = Math.random;
    return `<i style="left:${(i * 100) / 34 + r() * 4 - 3}%;font-size:${1.4 + r() * 2.4}em;--spin:${r() * 700 - 350}deg;animation-delay:${r() * 1.1}s;animation-duration:${1.5 + r() * 1.5}s">${what[i % what.length]}</i>`;
  }).join('');
  root.append(sky);
  setTimeout(() => sky.remove(), 4500);
}

/** The pen writes the answer across the whole screen, then gets out of the way. */
export async function scrawl(root: HTMLElement, yes: boolean): Promise<void> {
  const el = document.createElement('div'),
    pace = yes ? 110 : 170;
  squeak(yes ? 7 : 4, pace);
  yes ? chime() : slam();
  el.className = 'scrawl';
  el.setAttribute('role', 'status');
  el.innerHTML = `${verdict(yes, pace)}<p>${yes ? 'Chat said yes. Payment sent.' : 'Chat said no. Payment blocked.'}</p>`;
  root.append(el);
  setTimeout(() => rain(root, yes ? ['👟', '🎉', '💸'] : ['💀', '😭', '🚫']), yes ? 500 : 420);
  if (!yes) {
    root.classList.remove('shake');
    void root.offsetWidth;
    root.classList.add('shake');
  }
  await new Promise((r) => setTimeout(r, 3000));
  el.classList.add('gone');
  setTimeout(() => el.remove(), 300);
}

/** Run something slow behind a button and say, in plain words, what is happening or went wrong. */
export async function busy(
  b: HTMLButtonElement,
  doing: string,
  job: (say: (s: string) => void) => Promise<void>,
): Promise<void> {
  const was = b.innerHTML;
  wake();
  b.disabled = true;
  relabel(b, doing);
  document.querySelector('.oops')?.remove();
  try {
    await job((s) => {
      relabel(b, s);
    });
  } catch (e) {
    console.error(e);
    b.insertAdjacentHTML('afterend', `<p class="oops">${safe(explain(e))}</p>`);
  }
  if (b.isConnected) {
    b.disabled = false;
    b.innerHTML = was;
  }
}

/** The one line people need to know about names, wherever they are asked for one. */
export const NAMES = 'Everyone can see you’re here, but not how you vote.';
export const nameBox = (label: string) =>
  `<label>${label}<span class="named"><i id="me">${face(myName())}</i><input id="name" maxlength="${NAME_LENGTH}" value="${safe(myName())}" placeholder="Your name" autocomplete="nickname" required></span></label>`;
/** Your name draws your face while you type it. */
document.addEventListener('input', (e) => {
  const box = e.target as HTMLInputElement;
  if (box.id === 'name') $('#me').innerHTML = face(box.value.trim());
});

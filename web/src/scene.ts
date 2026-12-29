// A page of the film with words on it. The paper people were filmed one pose at a time, ahead of time,
// so a phone only has to play a short video. It plays once, then goes round from `loop`.
import { solid } from './buttons.ts';
import type { Item } from './doodles.ts';
import { $, wait } from './dom.ts';
import { wipe, written } from './pen.ts';
import { clink, clip, pop, slam, squeak, tick, unclip, wake } from './sound.ts';

type Film = { loop: number; cues: [seconds: number, sound: () => void][] };
const FILMS = {
  jay: { loop: 24 / 12, cues: [[0.25, slam]] },
  sheets: { loop: 62 / 12, cues: [[0, () => void clip('film/sheets.mp3')]] },
  you: {
    loop: 36 / 12,
    cues: [
      [0.5, pop],
      [2.2, tick],
    ],
  },
  saved: { loop: 34 / 12, cues: Array.from({ length: 7 }, (_, i) => [0.75 + i / 3, () => clink(i)]) },
  pot: {
    loop: 46 / 12,
    cues: [
      [0.4, () => clink(0)],
      [0.9, () => clink(1)],
      [1.4, () => clink(2)],
      [2.25, pop],
      [2.75, slam],
    ],
  },
  box: {
    loop: 1 / 12,
    cues: [
      [0.35, pop],
      [1.5, tick],
      [2.5, pop],
      [3.6, tick],
      [4.5, pop],
      [5.6, pop],
      [7.6, () => clink(1)],
    ],
  },
} satisfies Record<string, Film>;
/** Three of them were filmed once for each thing Jay wants. */
export type Reel = `jay-${Item}` | `sheets-${Item}` | `saved-${Item | 'bag'}` | 'you' | 'pot' | 'box';
const film = (name: Reel): Film => FILMS[name.split('-')[0] as keyof typeof FILMS];
export type Scene = {
  film: Reel;
  colour: string;
  title: string;
  text: string;
  small?: string;
  /** Our own markup, under the words. */
  extra?: string;
  next: string;
};

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Goes up when something is filmed again, so nobody keeps seeing the old one. */
const CUT = 2;
const upright = matchMedia('(max-aspect-ratio: 1/1)');
const reels = new Map<string, HTMLVideoElement>();
/** Fetches one before it is needed, tall for a phone and wide for a laptop. */
export function load(name: Reel): HTMLVideoElement {
  const shape = upright.matches ? 'tall' : 'wide',
    known = reels.get(name + shape);
  if (known) return known;
  const v = document.createElement('video');
  v.muted = v.playsInline = true;
  v.preload = 'auto';
  v.poster = `film/${name}-${shape}.jpg?${CUT}`;
  v.src = `film/${name}-${shape}.mp4?${CUT}`;
  v.setAttribute('aria-hidden', 'true');
  v.onended = () => {
    if (!v.isConnected || calm()) return;
    v.currentTime = film(name).loop;
    v.play().catch(() => {});
  };
  reels.set(name + shape, v);
  return v;
}

/** The screen all of it happens on. `turn` puts a page up, and the marker covers the change. */
export class Stage {
  readonly el = document.createElement('section');
  private busy = false;
  private timers: number[] = [];
  private readonly behind: HTMLElement;
  private film?: Reel;
  constructor(label: string, behind: HTMLElement) {
    this.behind = behind;
    this.el.className = 'stage';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', label);
    behind.inert = true;
    document.body.append(this.el);
    upright.addEventListener('change', this.roll);
  }
  /** Starts the film, in whichever shape fits. Also when somebody turns their phone. */
  private roll = (): void => {
    if (!this.film) return;
    const reel = load(this.film);
    this.el.querySelector('video')?.remove();
    this.el.prepend(reel);
    reel.currentTime = 0;
    reel.play().catch(() => {}); // a phone saving its battery shows the first picture instead
  };
  show(s: Scene, next: () => void, top = ''): void {
    this.hush();
    this.film = s.film;
    this.el.style.setProperty('--loud', s.colour);
    this.el.innerHTML = `${top}<div class="words"><h2>${written(s.title, 55, 250)}</h2><p>${s.text}</p>${s.small ? `<small>${s.small}</small>` : ''}${s.extra ?? ''}<button class="go" id="next">${solid(s.next)}</button></div>`;
    this.roll();
    if (!calm()) this.timers = film(s.film).cues.map(([at, sound]) => window.setTimeout(sound, at * 1000));
    $('#next', this.el).onclick = next;
    $('#next', this.el).focus({ preventScroll: true });
  }
  /** Back and forth with the marker, change what is underneath, and lift it off again. */
  async turn(change: () => void): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    wake();
    if (calm()) change();
    else {
      squeak(5, 80);
      document.body.insertAdjacentHTML('beforeend', wipe());
      const ink = document.body.lastElementChild!;
      await wait(430);
      change();
      setTimeout(() => ink.remove(), 480);
    }
    this.busy = false;
  }
  private hush(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    unclip();
  }
  close(): void {
    this.hush();
    upright.removeEventListener('change', this.roll);
    this.el.remove();
    this.behind.inert = false;
  }
}

/** One page on its own, over the chat. Goes away when you say so. */
export function moment(label: string, behind: HTMLElement, s: Scene): Promise<void> {
  const stage = new Stage(label, behind);
  return new Promise((done) => {
    const leave = () => {
      removeEventListener('hashchange', leave);
      stage.close();
      done();
    };
    addEventListener('hashchange', leave);
    stage.show(s, () => stage.turn(leave));
  });
}

/** Pages to tap through. You turn them, not a timer. Resolves at the end, or when they've had enough. */
export function book(label: string, behind: HTMLElement, pages: Scene[], enough: string): Promise<void> {
  const stage = new Stage(label, behind);
  // The first film gets the connection to itself for a moment.
  const rest = () => pages.forEach((p) => load(p.film));
  load(pages[0].film).addEventListener('canplaythrough', rest, { once: true });
  setTimeout(rest, 4000);
  return new Promise((done) => {
    let at = 0;
    const leave = () => {
      removeEventListener('hashchange', leave);
      removeEventListener('keydown', key);
      stage.close();
      done();
    };
    const show = (to: number) => {
      at = to;
      const dots = pages.map(
        (_, i) =>
          `<li><button data-to="${i}" aria-label="Page ${i + 1} of ${pages.length}"${i === at ? ' aria-current="step"' : ''}></button></li>`,
      );
      stage.show(
        pages[at],
        () => go(at + 1),
        `<header><ol>${pages.length > 1 ? dots.join('') : ''}</ol><button id="skip">${enough}</button></header>`,
      );
      $('#skip', stage.el).onclick = leave;
      stage.el.querySelectorAll<HTMLButtonElement>('[data-to]').forEach((b) => {
        b.onclick = () => go(+b.dataset.to!);
      });
    };
    const go = (to: number) => {
      if (to !== at && to >= 0) stage.turn(() => (to < pages.length ? show(to) : leave()));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') leave();
      if (e.key === 'ArrowRight' && at < pages.length - 1) go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    };
    addEventListener('hashchange', leave);
    addEventListener('keydown', key);
    show(0);
  });
}

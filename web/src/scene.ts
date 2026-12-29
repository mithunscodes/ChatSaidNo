// A page of the film with words on it. The paper people were filmed one pose at a time, ahead of time,
// so a phone only has to play a short video. It plays once, then goes round from `loop`.
import { solid } from './buttons.ts';
import { $, wait } from './dom.ts';
import { wipe, written } from './pen.ts';
import { clink, clip, pop, slam, squeak, tick, wake } from './sound.ts';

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
} satisfies Record<string, Film>;
export type Reel = keyof typeof FILMS;
export type Scene = { film: Reel; colour: string; title: string; text: string; small?: string; next: string };

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const reels = new Map<Reel, HTMLVideoElement>();
/** Fetches one before it is needed, tall for a phone and wide for a laptop. */
export function load(name: Reel): HTMLVideoElement {
  let v = reels.get(name);
  if (v) return v;
  v = document.createElement('video');
  const shape = matchMedia('(max-aspect-ratio: 1/1)').matches ? 'tall' : 'wide';
  v.muted = v.playsInline = true;
  v.preload = 'auto';
  v.poster = `film/${name}-${shape}.jpg`;
  v.src = `film/${name}-${shape}.mp4`;
  v.setAttribute('aria-hidden', 'true');
  v.onended = () => {
    if (!v.isConnected || calm()) return;
    v.currentTime = FILMS[name].loop;
    v.play().catch(() => {});
  };
  reels.set(name, v);
  return v;
}

/** The screen all of it happens on. `turn` puts a page up, and the marker covers the change. */
export class Stage {
  readonly el = document.createElement('section');
  private busy = false;
  private timers: number[] = [];
  private readonly behind: HTMLElement;
  constructor(label: string, behind: HTMLElement) {
    this.behind = behind;
    this.el.className = 'stage';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', label);
    behind.inert = true;
    document.body.append(this.el);
  }
  show(s: Scene, next: () => void, top = ''): void {
    const film = load(s.film);
    this.hush();
    this.el.style.setProperty('--loud', s.colour);
    this.el.innerHTML = `${top}<div class="words"><h2>${written(s.title, 55, 250)}</h2><p>${s.text}</p>${s.small ? `<small>${s.small}</small>` : ''}<button class="go" id="next">${solid(s.next)}</button></div>`;
    this.el.prepend(film);
    film.currentTime = 0;
    film.play().catch(() => {}); // a phone saving its battery shows the first picture instead
    if (!calm()) this.timers = FILMS[s.film].cues.map(([at, sound]) => window.setTimeout(sound, at * 1000));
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
  }
  close(): void {
    this.hush();
    this.behind.inert = false;
    this.el.remove();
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

// Three pages before the chat, so nobody walks in halfway through an argument. You turn them, not a timer,
// and the real chat is being opened on Stellar in the meantime.
import { $ } from './dom.ts';
import { Stage, load, type Scene } from './scene.ts';

const pages = (price: string): Scene[] => [
  {
    film: 'jay',
    colour: '#ffdd33',
    title: 'Jay wants *these.',
    text: `${price} for sneakers. Jay already owns four pairs.`,
    next: 'Next',
  },
  {
    film: 'sheets',
    colour: '#59d3bd',
    title: 'So we vote *in *secret.',
    text: 'Jay’s money is locked in a pot. More than half the chat has to say yes, or it goes into savings.',
    next: 'Next',
  },
  {
    film: 'you',
    colour: '#ffdd33',
    title: 'One of them is *you.',
    text: 'You, Sam and Noor decide. Jay will ask who said no, and you can lie.',
    small: 'Jay, Sam and Noor are made up. The vote is real, on Stellar’s test network.',
    next: 'Enter the chat',
  },
];

/** Resolves when they walk in, or skip it. */
export function intro(price: string, behind: HTMLElement): Promise<void> {
  const all = pages(price),
    stage = new Stage('What this is', behind);
  // The first film gets the connection to itself for a moment.
  const first = load('jay');
  const rest = () => [...all.map((p) => p.film), 'saved' as const].forEach(load);
  first.addEventListener('canplaythrough', rest, { once: true });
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
      const dots = all.map(
        (_, i) =>
          `<li><button data-to="${i}" aria-label="Page ${i + 1} of ${all.length}"${i === at ? ' aria-current="step"' : ''}></button></li>`,
      );
      stage.show(
        all[at],
        () => go(at + 1),
        `<header><ol>${dots.join('')}</ol><button id="skip">Skip</button></header>`,
      );
      $('#skip', stage.el).onclick = leave;
      stage.el.querySelectorAll<HTMLButtonElement>('[data-to]').forEach((b) => {
        b.onclick = () => go(+b.dataset.to!);
      });
    };
    const go = (to: number) => {
      if (to !== at && to >= 0) stage.turn(() => (to < all.length ? show(to) : leave()));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') leave();
      if (e.key === 'ArrowRight' && at < all.length - 1) go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    };
    addEventListener('hashchange', leave);
    addEventListener('keydown', key);
    show(0);
  });
}

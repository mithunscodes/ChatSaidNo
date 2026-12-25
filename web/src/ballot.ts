// The two buttons. Whoever is asking is on both of them, and they are not above emotional blackmail.
import { cooking, face } from './doodles.ts';
import { lettering, patch } from './pen.ts';
import { NO, YES } from './words.ts';

const button = (id: 'no' | 'yes', label: string, who: string) =>
  `<button class="${id}" id="${id}">${patch()}${who}${lettering(label)}<span class="sr">${label}</span></button>`;
export const ballots = (asking: string) =>
  `<div class="votes">${button('no', NO, face(asking, true))}${button('yes', YES, cooking(asking))}</div>`;

/** The tap: bits fly off the button while Stellar gets to work. */
export function burst(from: HTMLElement, yes: boolean): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { left, top, width, height } = from.getBoundingClientRect(),
    what = yes ? ['🍳', '🔥', '🧈'] : ['💀', '💔', '😭'],
    el = document.createElement('div');
  el.className = 'burst';
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${left + width / 2}px`;
  el.style.top = `${top + height / 2}px`;
  el.innerHTML = Array.from({ length: 16 }, (_, i) => {
    const turn = (i / 16) * Math.PI * 2 + Math.random() * 0.4,
      far = 0.6 + Math.random() * 0.7;
    return `<i style="--x:${(Math.cos(turn) * width * 0.55 * far).toFixed()}px;--y:${(Math.sin(turn) * height * 1.7 * far - height * 0.8).toFixed()}px;--spin:${(Math.random() * 540 - 270).toFixed()}deg">${what[i % what.length]}</i>`;
  }).join('');
  document.body.append(el);
  setTimeout(() => el.remove(), 1000);
}

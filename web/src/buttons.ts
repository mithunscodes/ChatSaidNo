// Every button that isn't a vote. Filled in means "do this", outlined means "or this".
import { handwritten, outline, patch } from './pen.ts';

export const solid = (label: string, doodle = '') => `${patch()}${doodle}${handwritten(label)}`;
export const outlined = (label: string, doodle = '') => `${outline()}${doodle}${handwritten(label)}`;
/** Change what a button says without rubbing out the button. */
export function relabel(b: HTMLElement, label: string): void {
  if (b.classList.contains('plain')) b.innerHTML = outlined(label);
  else if (b.classList.contains('go')) b.innerHTML = solid(label);
  else b.textContent = label;
}

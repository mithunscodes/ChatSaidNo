// The pages before the chat, so nobody walks in halfway through an argument.
// The real chat is being opened on Stellar in the meantime.
import { book, load, type Scene } from './scene.ts';
import type { Story } from './stories.ts';

let met = false;
/** Everything the first time. After that you know the rules, so it's just what Jay wants now. */
export function intro(s: Story, behind: HTMLElement): Promise<void> {
  const again = met,
    wants: Scene = { film: `jay-${s.item}`, colour: '#ffdd33', title: s.title, text: s.text, next: 'Next' };
  met = true;
  setTimeout(() => load(`saved-${s.item}`), 6000); // most people say no
  if (again) return book('What Jay wants now', behind, [{ ...wants, next: 'Enter the chat' }], 'Skip');
  return book(
    'What this is',
    behind,
    [
      {
        film: 'pot',
        colour: '#ff9ccf',
        title: 'Jay can’t *save.',
        text: 'Jay wants to move out, but keeps spending the money. So Jay locked it in a pot that only friends can open.',
        small: 'For when someone has to say no, and nobody wants to be the one.',
        next: 'Next',
      },
      wants,
      {
        film: `sheets-${s.item}`,
        colour: '#59d3bd',
        title: 'You vote *in *secret.',
        text: 'You, Sam and Noor decide. Two of you have to say yes. Jay will ask who said no, and you can lie.',
        small: 'Jay, Sam and Noor are made up. The vote is real, on Stellar’s test network.',
        next: 'Enter the chat',
      },
    ],
    'Skip',
  );
}

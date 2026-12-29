// The pages before the chat, so nobody walks in halfway through an argument.
// The real chat is being opened on Stellar in the meantime.
import { book, load } from './scene.ts';
import type { Story } from './stories.ts';

let met = false;
/** Everything the first time. After that you know the rules, so it's just what Jay wants now. */
export function intro(s: Story, behind: HTMLElement): Promise<void> {
  const again = met;
  met = true;
  setTimeout(() => load(`saved-${s.item}`), 6000); // most people say no
  return book(
    'What this is',
    behind,
    [
      {
        film: `jay-${s.item}`,
        colour: '#ffdd33',
        title: s.title,
        text: s.text,
        next: again ? 'Enter the chat' : 'Next',
      },
      ...(again
        ? []
        : [
            {
              film: `sheets-${s.item}` as const,
              colour: '#59d3bd',
              title: 'So we vote *in *secret.',
              text: 'Jay’s money is locked in a pot. More than half the chat has to say yes, or it goes into savings.',
              next: 'Next',
            },
            {
              film: 'you' as const,
              colour: '#ffdd33',
              title: 'One of them is *you.',
              text: 'You, Sam and Noor decide. Jay will ask who said no, and you can lie.',
              small: 'Jay, Sam and Noor are made up. The vote is real, on Stellar’s test network.',
              next: 'Enter the chat',
            },
          ]),
    ],
    'Skip',
  );
}

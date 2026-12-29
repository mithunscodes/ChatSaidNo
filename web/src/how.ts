// "How it works". It opens over the chat instead of replacing it, so nobody loses their place in the demo.
import address from './address.json';
import { outlined } from './buttons.ts';
import { icon } from './doodles.ts';
import { $ } from './dom.ts';
import { book } from './scene.ts';

const link = (to: string, label: string, what: 'code' | 'paper') =>
  `<a class="plain" href="${to}" target="_blank" rel="noreferrer">${outlined(label, icon(what))}</a>`;

export const how = (): Promise<void> =>
  book(
    'How it works',
    $('#app'),
    [
      {
        film: 'pot',
        colour: '#ff9ccf',
        title: 'Money goes in *the *pot.',
        text: 'It’s for big wants, not every coffee. A contract on Stellar holds it, with no admin, so even Jay can’t sneak it out.',
        next: 'Next',
      },
      {
        film: 'sheets-sneakers',
        colour: '#59d3bd',
        title: 'Friends vote *in *secret.',
        text: 'To spend any of it, Jay has to ask. More than half the chat has to say yes, and not voting is a no.',
        next: 'Next',
      },
      {
        film: 'box',
        colour: '#ffdd33',
        title: 'It never learns *who.',
        text: 'Your vote proves you’re in the chat and haven’t voted yet, but not which one you are. It’s called a zero-knowledge proof.',
        next: 'Next',
      },
      {
        film: 'saved-sneakers',
        colour: '#3ed07a',
        title: 'A no is *savings.',
        text: 'The payment gets blocked and the money is set aside. Jay gets it back later, on a date picked at the start.',
        next: 'Next',
      },
      {
        film: 'sheets-goose',
        colour: '#ff9ccf',
        title: 'What about *haters?',
        text: 'They get one vote, and they can’t touch the money. With five friends, you only need three of the other four.',
        extra: `<div class="row">${link('https://github.com/mithunscodes/ChatSaidNo', 'The code', 'code')}${link(`https://stellar.expert/explorer/testnet/contract/${address.contract}`, 'The contract', 'paper')}</div>`,
        next: 'Got it',
      },
    ],
    'Close',
  );

// The form that starts a chat of your own.
import { Keypair } from '@stellar/stellar-sdk';
import { UNIT, clock, stranger, syncClock } from './chain.ts';
import { solid } from './buttons.ts';
import { app } from './demo.ts';
import { $, busy, frame, nameBox } from './dom.ts';
import { icon } from './doodles.ts';
import { handwritten, outline, patch } from './pen.ts';
import { hideName } from './secret.ts';
import { keep, mineList, myName, type Mine } from './store.ts';

const when = (at = Date.now()) =>
  new Date(at).toLocaleString('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const DAYS: [number, string][] = [
  [1, 'Tomorrow'],
  [7, 'In a week'],
  [30, 'In a month'],
];

export function newChat(root: HTMLElement): void {
  const old = mineList().slice(0, 4);
  root.innerHTML = frame(
    'you, and whoever you invite',
    '<p>Put your fun money in a pot. To spend any of it, more than half your friends have to say yes.</p>',
  );
  $('#tray').remove();
  $('#talk').outerHTML = `<div class="talk"><form class="form" id="form">
      <div class="pair">${nameBox('What do your friends call you?')}
      <label>How much goes in the pot?<input id="amount" type="number" min="1" max="9000" value="5000" inputmode="numeric" required></label></div>
      <fieldset><legend>When do you get back what’s left?</legend>${DAYS.map(
        ([d, t], i) =>
          `<label class="pick"><input type="radio" name="days" value="${d}"${i === 1 ? ' checked' : ''}><span>${outline()}${patch()}${handwritten(t)}</span></label>`,
      ).join('')}</fieldset>
      <button class="go" id="open">${solid('Start the chat', icon('add'))}</button>
      <p class="hint">It’s for the big wants, not every coffee. It’s free test money, so nothing here costs you anything. It does lock for real though: until that date nobody can take it out, including you.</p>
      ${old.length ? `<p class="old">Go back to ${old.map(({ chat, mine }) => `<a href="#/chat/${chat}">${mine.owner ? 'your chat' : 'a friend’s chat'} from ${when(mine.at)}</a>`).join(', ')}</p>` : ''}</form></div>`;
  $<HTMLFormElement>('#form').onsubmit = (e) => {
    e.preventDefault();
    const name = myName($<HTMLInputElement>('#name').value.trim()),
      amount = Math.round(+$<HTMLInputElement>('#amount').value),
      days = +$<HTMLInputElement>('[name=days]:checked').value;
    busy($<HTMLButtonElement>('#open'), 'Getting you test money…', async (say) => {
      const [owner, shop] = await Promise.all([stranger(), stranger(), syncClock()]),
        invite = Keypair.random(),
        chat = invite.publicKey();
      say('Opening the chat…');
      await app.open(owner, chat, await hideName(name, invite.rawSecretKey()), Math.floor(clock()) + days * 86400);
      const mine: Mine = { invite: invite.secret(), owner: owner.secret(), shop: shop.secret() };
      keep(chat, mine);
      say('Filling the pot…');
      await app.topUp(owner, chat, BigInt(amount) * UNIT).catch(console.error); // the chat is open, and has its own button to add money
      location.hash = `#/chat/${chat}`;
    });
  };
}

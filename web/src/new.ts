// The form that starts a chat of your own.
import { Keypair } from '@stellar/stellar-sdk';
import { UNIT, clock, stranger, syncClock } from './chain.ts';
import { app } from './demo.ts';
import { $, busy, nameBox } from './dom.ts';
import { hideName } from './secret.ts';
import { keep, mineList, myName, type Mine } from './store.ts';

const when = (at = Date.now()) =>
  new Date(at).toLocaleString('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function newChat(root: HTMLElement): void {
  const old = mineList().slice(0, 4);
  root.innerHTML = `<div class="stage"><section class="pitch"><a class="mark" href="#/">Chat Said No</a><h1>Put your money where your friends can see it.</h1><p>You can’t spend any of it without asking. More than half of them have to say yes, and silence means no.</p>
    ${old.length ? `<p class="old">Your chats: ${old.map(({ chat, mine }) => `<a href="#/chat/${chat}">${mine.owner ? 'yours' : 'a friend’s'}, ${when(mine.at)}</a>`).join(' ')}</p>` : ''}</section>
    <form class="phone sheet" id="form"><h2>New chat</h2>
      ${nameBox('What do your friends call you?')}
      <label>How much goes in the pot?<input id="amount" type="number" min="1" max="9000" value="5000" inputmode="numeric" required></label>
      <fieldset><legend>When do you get back whatever’s left?</legend>${[
        [1, 'Tomorrow'],
        [7, 'In a week'],
        [30, 'In a month'],
      ]
        .map(
          ([d, t], i) =>
            `<label class="pick"><input type="radio" name="days" value="${d}"${i === 1 ? ' checked' : ''}><span>${t}</span></label>`,
        )
        .join('')}</fieldset>
      <button class="go" id="open">Start the chat</button><p class="hint">This uses free test money on Stellar’s test network. Until that date, nobody can take the pot out, not even you.</p></form></div>`;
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

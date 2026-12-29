// "How it works". It opens over the chat instead of replacing it, so nobody loses their place in the demo.
import address from './address.json';
import { outlined, solid } from './buttons.ts';
import { face, icon, nobody } from './doodles.ts';
import { scratchedOut } from './pen.ts';

const said = (who: string, text: string) =>
  `<li class="them">${face(who)}<div class="bubble"><b class="who" data-who="${who}">${who}</b>${text}</div></li>`;

export function how(): void {
  const el = document.createElement('dialog');
  el.className = 'how';
  el.setAttribute('aria-labelledby', 'how-title');
  el.innerHTML = `<h2 id="how-title" tabindex="-1" autofocus>How it works</h2>
    <ol class="talk">
      ${said('Jay', 'I put my fun money in a pot, for big wants like sneakers. Nobody has to vote on my coffee.')}
      ${said('Sam', 'To spend it, Jay has to ask us. More than half of us have to say yes, and not voting is a no.')}
      <li class="them">${nobody()}<div class="bubble"><b class="who">${scratchedOut()}<span class="sr">Someone</span></b>Nobody can see who voted what. Not even Jay.</div></li>
      ${said('Noor', 'If it’s a no, the payment gets blocked and the money goes into Jay’s savings.')}
      ${said('Sam', 'And if one of us just hates Jay? That’s still only one vote, and they can’t touch the money.')}
    </ol>
    <div class="fine-print">
      <p>A contract on Stellar holds the pot and counts the votes. Every vote comes with a zero-knowledge proof that it’s from somebody in the chat, without saying who. There’s no server of ours and no admin, so nobody can peek or overrule the chat.</p>
      <div class="row"><button class="go" id="how-done">${solid('Back to the chat')}</button><a class="plain" href="https://github.com/mithunscodes/ChatSaidNo" target="_blank" rel="noreferrer">${outlined('The code', icon('code'))}</a><a class="plain" href="https://stellar.expert/explorer/testnet/contract/${address.contract}" target="_blank" rel="noreferrer">${outlined('The contract', icon('paper'))}</a></div>
    </div>`;
  const leave = () => el.close();
  el.addEventListener('close', () => {
    removeEventListener('hashchange', leave);
    el.remove();
  });
  // A tap outside closes it. The box has no padding, so only the outside can be the dialog itself.
  el.addEventListener('click', (e) => {
    if (e.target === el || (e.target as HTMLElement).closest('#how-done')) leave();
  });
  addEventListener('hashchange', leave);
  document.body.append(el);
  el.showModal();
}

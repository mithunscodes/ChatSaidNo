// The opening scene. The people are pretend and say so, but the purchase is real: while they argue,
// this page opens a real chat on Stellar's test network, and your tap is a real secret vote in it.
import { Keypair } from '@stellar/stellar-sdk';
import address from './address.json';
import { ChatSaidNo, UNIT, clock, explain, receipt, stranger, syncClock, type Ask, type Done } from './chain.ts';
import { $, ChatView, money, safe, stamp, wait } from './dom.ts';
import { hide, hideName, newFriend, secretVote, type Files, type Friend } from './secret.ts';
import { chime, pop, slam, tick, wake } from './sound.ts';
import { NO, YES, blocked, bought, anyReply, hunt, readReply, replyNumber } from './words.ts';

/** The two files that make proofs. Fetched once when the page opens, so a tap never waits for the network. */
const once = async (name: string) => {
  const r = await fetch(new URL(name, document.baseURI));
  if (!r.ok) throw new Error('Could not load the voting files. Refresh the page.');
  return URL.createObjectURL(await r.blob());
};
let loading: Promise<Files> | undefined;
export function files(): Promise<Files> {
  loading ??= Promise.all([once('semaphore-4.wasm'), once('semaphore-4.zkey')]).then(([wasm, zkey]) => ({
    wasm,
    zkey,
  }));
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}
files().catch(() => {});
export const app = new ChatSaidNo(address.contract);
const JAY = '#7c4dff',
  SAM = '#00a3c4',
  NOOR = '#ff7a1a',
  PRICE = 2400,
  POT = 5000;
type Ready = {
  chat: string;
  me: Friend;
  codes: Uint8Array[];
  scope: Uint8Array;
  poster: Keypair;
  closes: number;
  ahead: Ask;
};

/** Open a real chat, ask to buy the sneakers, and cast the two pretend friends' real votes. */
async function setUp(say: (s: string) => void): Promise<Ready> {
  say('Opening a real chat on Stellar…');
  const [owner, shop, poster] = await Promise.all([stranger(), stranger(), stranger(), syncClock()]);
  const invite = Keypair.random(),
    me = newFriend(),
    sam = newFriend(),
    noor = newFriend(),
    codes = [me, sam, noor].map((f) => f.code);
  const words = await hide({ item: 'Sneakers', excuse: 'I had a hard week', face: '👟' }, invite.rawSecretKey());
  const names = await Promise.all(['Jay', 'You', 'Sam', 'Noor'].map((n) => hideName(n, invite.rawSecretKey())));
  const chat = invite.publicKey(),
    scope = await app.scope(chat, 0),
    f = await files();
  // Their votes only need the chat's name, so make them while the chat is opening.
  const votes = Promise.all([
    secretVote(noor, codes, scope, true, 0, f),
    secretVote(sam, codes, scope, false, replyNumber(false, 2), f),
  ]);
  votes.catch(() => {});
  await app.openAgain(owner, chat, names, Math.floor(clock()) + 7 * 86400, codes, BigInt(POT) * UNIT, {
    price: BigInt(PRICE) * UNIT,
    to: shop.publicKey(),
    words,
    seconds: 120,
  });
  say('Two real secret votes are going in…');
  const ahead = (await app.vote(shop, chat, 0, ...(await votes))).value;
  say('Live on Stellar. Waiting for you.');
  return { chat, me, codes, scope, poster, closes: ahead.closes, ahead };
}

export async function opening(root: HTMLElement): Promise<void> {
  root.innerHTML = `<div class="stage">
    <section class="pitch"><a class="mark" href="#/">Chat Said No</a><h1 id="head">Chat, should they buy this?</h1><p id="sub">Your friends vote in secret on what you buy. You’ll never know who said no.</p></section>
    <section class="phone" id="phone"><header class="bar"><i class="face" style="--c:${JAY}">J</i><div><b>the group chat 💀</b><small>Jay, Sam, Noor and you</small></div><button class="mute" id="mute">Sound on</button></header>
      <ol class="talk" id="talk" aria-live="polite"></ol><div class="tray" id="tray"></div><p class="live" id="live"></p></section><section id="more"></section></div>`;
  const phone = $('#phone'),
    chat = new ChatView($('#talk')),
    tray = $('#tray'),
    live = $('#live'),
    here = () => phone.isConnected;
  const ready = setUp((s) => {
    live.textContent = s;
  });
  ready.catch(() => {});

  let real: Ready | undefined,
    broken: unknown,
    picked = false;
  ready.then(
    (r) => {
      real = r;
    },
    (e) => {
      broken = e;
    },
  );
  await wait(350);
  pop();
  chat.say('chat should i buy this', 'Jay', 'them', JAY);
  await wait(450);
  chat.card(
    `<div class="buy"><span class="pic">👟</span><div><b>Sneakers</b><strong>${money(PRICE)}</strong><q>I had a hard week</q></div></div>`,
  );
  // They argue for as long as Stellar needs, so there is never a loading screen.
  const lines: [string, string, string][] = [
    ['you said that last week', 'Sam', SAM],
    ['let them live 😭', 'Noor', NOOR],
    ['they own 4 pairs', 'Sam', SAM],
    ['these are different', 'Jay', JAY],
    ['HOW', 'Sam', SAM],
    ['the vibe', 'Jay', JAY],
    ['ok vote. no names 🤫', 'Noor', NOOR],
    ['i already know what sam put', 'Jay', JAY],
    ['you literally don’t', 'Sam', SAM],
    ['that’s the whole point', 'Noor', NOOR],
  ];
  for (const [i, [text, who, face]] of lines.entries()) {
    if (!here() || broken || (real && i >= 3)) break;
    await chat.type(text, who, face, 750 + text.length * 22);
    pop();
    await wait(260);
  }
  try {
    real ??= await ready;
  } catch (e) {
    broken = e;
  }
  if (!here()) return;
  if (broken || !real) return failed(broken);

  const now = real;
  for (const n of now.ahead.replies) {
    const r = readReply(n);
    await wait(550);
    pop();
    chat.secret(r.text, r.yes);
  }
  $('#head').textContent = 'You’re the deciding vote.';
  tray.innerHTML = `<p class="score" id="score"></p><div class="votes"><button class="no" id="no">${NO}</button><button class="yes" id="yes">${YES}</button></div>`;
  phone.classList.add('deciding');
  const choose = (yes: boolean | undefined) => {
    if (!picked) {
      picked = true;
      wake();
      finish(yes);
    }
  };
  $('#no').onclick = () => choose(false);
  $('#yes').onclick = () => choose(true);
  const count = () => {
    if (picked || !here()) return;
    const left = Math.max(0, now.closes - Math.floor(clock()));
    $('#score').innerHTML = `<b>1 yes, 1 no.</b> ${left}s left. Silence means no.`;
    if (!left) return choose(undefined);
    if (left <= 10) tick();
    setTimeout(count, 1000);
  };
  count();

  function failed(e: unknown): void {
    console.error(e);
    tray.innerHTML = `<p class="oops">${safe(explain(e))}</p><button class="go" id="retry">Try again</button>`;
    $('#retry').onclick = () => opening(root);
  }

  async function finish(yes: boolean | undefined): Promise<void> {
    phone.classList.remove('deciding');
    const mine = anyReply(!!yes);
    tray.innerHTML = `<p class="sealing"><i></i><span id="step">${yes === undefined ? 'Time’s up. Telling Stellar…' : 'Locking your vote…'}</span></p>`;
    try {
      let done: Done<Ask>,
        tag = '';
      if (yes === undefined) {
        await wait(6000);
        done = await app.timeUp(now.poster, now.chat, 0);
      } else {
        const vote = await secretVote(now.me, now.codes, now.scope, yes, mine, await files());
        tag = [...vote.tag].map((b) => b.toString(16).padStart(2, '0')).join('');
        $('#step').textContent = 'Stellar is checking it…';
        done = await app.vote(now.poster, now.chat, 0, vote);
        if (!here()) return;
        pop(true);
        chat.secret(readReply(mine).text, yes);
      }
      await wait(500);
      const ok = done.value.state === 'bought',
        words = ok ? bought : blocked;
      ok ? chime() : slam();
      stamp(phone, words.stamp, words.under, ok);
      phone.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      tray.innerHTML = '';
      live.innerHTML = `Jay, Sam and Noor are pretend. The vote is real. <a href="${receipt(done.hash)}" target="_blank" rel="noreferrer">See the receipt</a>`;
      after(ok, yes, done, tag);
    } catch (e) {
      if (yes !== undefined && clock() >= now.closes - 3) return finish(undefined); // tapped as the time ran out
      failed(e);
    }
  }

  function after(ok: boolean, yes: boolean | undefined, done: Done<Ask>, tag: string): void {
    $('#head').textContent =
      yes === undefined
        ? 'You said nothing. That’s a no.'
        : ok
          ? 'You let them cook.'
          : 'You said no. Jay will never know.';
    $('#sub').textContent = ok
      ? `${money(PRICE)} went to the shop, because two of three friends said yes.`
      : `The ${money(PRICE)} never left. It went straight into Jay’s savings.`;
    $('#more').innerHTML =
      `<div class="hunt"><p>Now be Jay. Try to work out who it was.</p><button class="next" id="hunt">Who said ${ok ? 'yes' : 'no'}?</button><p id="found" role="status"></p></div>
      ${tag ? `<details class="saw"><summary>What Stellar saw</summary><dl><dt>The vote</dt><dd>${yes ? 'Yes' : 'No'}, from someone in this chat</dd><dt>Posted by</dt><dd>A brand-new wallet used once</dd><dt>Voting twice?</dt><dd>No. This one-time tag has not been used: <code>${tag.slice(0, 16)}…</code></dd><dt>Who it was</dt><dd>Not there. The proof was checked without it</dd><dt>Cost</dt><dd>${done.fee.toFixed(4)} XLM</dd></dl></details>` : ''}
      <div class="row"><a class="go" href="#/new">Start your own chat</a><button class="quiet" id="again">Play it again</button></div>`;
    let tries = 0;
    $('#hunt').onclick = () => {
      $('#found').textContent = hunt[tries++ % hunt.length];
      tick();
    };
    $('#again').onclick = () => opening(root);
  }
}

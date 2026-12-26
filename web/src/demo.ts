// The opening scene. The people are pretend and say so, but the purchase is real: while they argue,
// this page opens a real chat on Stellar's test network, and your tap is a real secret vote in it.
import { Keypair } from '@stellar/stellar-sdk';
import address from './address.json';
import { ChatSaidNo, UNIT, clock, explain, receipt, stranger, syncClock, type Ask, type Done } from './chain.ts';
import { ballots, burst } from './ballot.ts';
import { outlined, solid } from './buttons.ts';
import { guilty, icon, innocent } from './doodles.ts';
import { $, ChatView, frame, money, safe, scrawl, stake, wait } from './dom.ts';
import { hide, hideName, newFriend, secretVote, type Files, type Friend } from './secret.ts';
import { handwritten, outline, scratchedOut } from './pen.ts';
import { myName } from './store.ts';
import { pop, squeak, tick, wake } from './sound.ts';
import { after, anyReply, argument, readReply, replyNumber, type Line } from './words.ts';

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
const PRICE = 2400,
  POT = 5000,
  WANT = { item: 'Sneakers', excuse: 'i had a hard week', face: '👟' };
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
  const words = await hide(WANT, invite.rawSecretKey());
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
  say('Two secret votes are going in…');
  const ahead = (await app.vote(shop, chat, 0, ...(await votes))).value;
  return { chat, me, codes, scope, poster, closes: ahead.closes, ahead };
}

export async function opening(root: HTMLElement): Promise<void> {
  root.innerHTML = frame(
    'Jay, Sam, Noor, you',
    '<p>Your friends vote in secret on what you buy. You’ll never know who said no.</p>',
  );
  const page = $('#chat'),
    chat = new ChatView($('#talk')),
    tray = $('#tray'),
    here = () => page.isConnected;
  tray.innerHTML = '<p class="wait" id="step"></p>';
  chat.note('Jay, Sam and Noor are made up. The vote is real, on Stellar’s test network.');
  const ready = setUp((s) => {
    $('#step', page).textContent = s;
  });
  let real: Ready | undefined,
    broken: unknown,
    picked = false;
  ready.then(
    (r) => {
      real = r;
    },
    (e) => {
      broken = e ?? new Error();
    },
  );
  let sad = false; // Jay's face, once the answer is in
  const talk = async (lines: Line[], stop = (_: number) => false) => {
    for (const [i, [who, text, reactions = '']] of lines.entries()) {
      if (!here() || stop(i)) return;
      const said = await chat.type(text, who, 550 + text.length * 22, sad && who === 'Jay');
      pop();
      await wait(240);
      for (const r of new Intl.Segmenter().segment(reactions)) {
        chat.react(said, r.segment);
        tick();
        await wait(260);
      }
    }
  };

  await wait(350);
  pop();
  chat.say('chat should i buy this', 'Jay');
  await wait(450);
  const picture = chat.want('Jay', WANT, money(PRICE));
  // They argue for as long as Stellar needs, so there is never a loading screen.
  await talk(argument.slice(0, 1));
  if (!here()) return;
  chat.point(picture);
  squeak(5, 190);
  await wait(1000);
  await talk(argument.slice(1), (i) => !!broken || (!!real && i >= 3));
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
  tray.innerHTML = `<div id="score"></div>${ballots('Jay')}`;
  const choose = (yes: boolean | undefined) => {
    if (!picked) {
      picked = true;
      wake();
      if (yes !== undefined) burst($(yes ? '#yes' : '#no'), yes);
      finish(yes);
    }
  };
  $('#no').onclick = () => choose(false);
  $('#yes').onclick = () => choose(true);
  const count = () => {
    if (picked || !here()) return;
    const left = Math.max(0, now.closes - Math.floor(clock()));
    $('#score').innerHTML = stake(
      WANT,
      money(PRICE),
      'One yes, one no. You decide.',
      `${left}s left. If you say nothing, it’s a no.`,
    );
    if (!left) return choose(undefined);
    if (left <= 10) {
      tick();
      $('.votes').classList.add('late');
    }
    setTimeout(count, 1000);
  };
  count();

  function failed(e: unknown): void {
    console.error(e);
    tray.innerHTML = `<p class="oops">${safe(explain(e))}</p><button class="go" id="retry">${solid('Try again', icon('again'))}</button>`;
    $('#retry').onclick = () => opening(root);
  }

  async function finish(yes: boolean | undefined): Promise<void> {
    let mine = anyReply(!!yes);
    while (now.ahead.replies.includes(mine)) mine = anyReply(!!yes); // don't sound like whoever went before you
    tray.innerHTML = `<p class="wait" id="step">${yes === undefined ? 'Time’s up. Telling Stellar…' : 'Scratching your name out…'}</p>`;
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
      if (here()) await aftermath(done.value.state === 'bought', yes, done, tag);
    } catch (e) {
      if (yes !== undefined && clock() >= now.closes - 3) return finish(undefined); // tapped as the time ran out
      failed(e);
    }
  }

  async function aftermath(ok: boolean, yes: boolean | undefined, done: Done<Ask>, tag: string): Promise<void> {
    tray.innerHTML = '';
    await scrawl(page, ok);
    if (!here()) return;
    chat.answer(
      WANT,
      ok,
      ok ? `${money(PRICE)} went to the shop.` : `The ${money(PRICE)} went into Jay’s savings instead.`,
    );
    chat.aside(
      `That really happened on Stellar. <a href="${receipt(done.hash)}" target="_blank" rel="noreferrer">Here’s the receipt</a>`,
    );
    await wait(1600);
    sad = !ok;
    const lines = after[ok ? 'yes' : yes === undefined ? 'silent' : 'no'];
    await talk(lines.first);
    if (!here()) return;
    tray.innerHTML = `<p>They’re all looking at you.</p><div class="row"><button class="go" id="deny">${solid('Not me', innocent(myName()))}</button><button class="go" id="confess">${solid('It was me', guilty(myName()))}</button></div>`;
    const answer = (text: string, then: Line[]) => async () => {
      tray.innerHTML = '';
      pop(true);
      chat.mine(text);
      await wait(500);
      await talk(then);
      if (here()) last();
    };
    $('#deny').onclick = answer('not me', lines.denied);
    $('#confess').onclick = answer('it was me', lines.confessed);

    function last(): void {
      chat.aside(saw(yes, done, tag)).classList.add('saw');
      tray.innerHTML = `<div class="row"><a class="go" href="#/new">${solid('Start your own', icon('add'))}</a><button class="plain" data-how>${outlined('How it works', icon('ask'))}</button><button class="plain" id="again">${outlined('Again', icon('again'))}</button></div>`;
      $('#again').onclick = () => opening(root);
    }
  }
}

/** Everything the network knows about what just happened. The one thing missing is a name. */
function saw(yes: boolean | undefined, done: Done<Ask>, tag: string): string {
  const rows =
    yes === undefined
      ? [
          ['Votes', 'One yes, one no, and one that never came'],
          ['From', `${scratchedOut()} Stellar doesn’t know who voted, or who didn’t`],
          ['So', 'It’s a no. More than half of Jay’s friends have to say yes'],
        ]
      : [
          ['Vote', yes ? 'Yes' : 'No'],
          ['From', `${scratchedOut()} Someone in this chat. There’s a proof of that, and it doesn’t say which one`],
          ['Sent by', 'A new wallet, used once, so it says nothing about you'],
          ['Voting twice', `Gets refused. A second vote would have the same tag, <code>${tag.slice(0, 8)}</code>`],
        ];
  rows.push([
    'Cost',
    `${done.fee.toFixed(4)} XLM. <a href="${receipt(done.hash)}" target="_blank" rel="noreferrer">See it on Stellar</a>`,
  ]);
  return `${outline()}<h2>${handwritten('What Stellar saw')}</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

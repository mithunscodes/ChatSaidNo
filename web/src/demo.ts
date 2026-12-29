// The opening scene. The people are pretend and say so, but the purchase is real: while they argue,
// this page opens a real chat on Stellar's test network, and your tap is a real secret vote in it.
import { Keypair } from '@stellar/stellar-sdk';
import address from './address.json';
import { ChatSaidNo, UNIT, clock, explain, receipt, stranger, syncClock, type Ask, type Done } from './chain.ts';
import { ballots, burst, onReason, reasons } from './ballot.ts';
import { outlined, solid } from './buttons.ts';
import { guilty, icon, innocent, thing } from './doodles.ts';
import { $, ChatView, frame, money, safe, saved, scrawl, stake, wait } from './dom.ts';
import { intro } from './intro.ts';
import { load } from './scene.ts';
import { hide, hideName, newFriend, secretVote, type Files, type Friend } from './secret.ts';
import { handwritten, outline, scratchedOut } from './pen.ts';
import { myName } from './store.ts';
import { pop, squeak, tick, wake } from './sound.ts';
import { nextStory, serious, type Story } from './stories.ts';
import { readReply, silence, type Line } from './words.ts';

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
export const app = new ChatSaidNo(address.contract);
const POT = 5000;
type Ready = {
  chat: string;
  me: Friend;
  codes: Uint8Array[];
  scope: Uint8Array;
  poster: Keypair;
  closes: number;
  ahead: Ask;
};

/** How long a message needs before the next one, for somebody who reads slowly. */
const reading = (text: string) => 500 + text.length * 55;

/** Open a real chat, ask for whatever it is this time, and cast the two pretend friends' real votes. */
async function setUp(story: Story, say: (s: string) => void): Promise<Ready> {
  say('Opening a real chat on Stellar…');
  const [owner, shop, poster] = await Promise.all([stranger(), stranger(), stranger(), syncClock()]);
  const invite = Keypair.random(),
    me = newFriend(),
    sam = newFriend(),
    noor = newFriend(),
    codes = [me, sam, noor].map((f) => f.code);
  const words = await hide(story.want, invite.rawSecretKey());
  const names = await Promise.all(['Jay', 'You', 'Sam', 'Noor'].map((n) => hideName(n, invite.rawSecretKey())));
  const chat = invite.publicKey(),
    scope = await app.scope(chat, 0),
    f = await files();
  // Their votes only need the chat's name, so make them while the chat is opening.
  const votes = Promise.all([
    secretVote(noor, codes, scope, ...story.votes.noor, f),
    secretVote(sam, codes, scope, ...story.votes.sam, f),
  ]);
  votes.catch(() => {});
  await app.openAgain(owner, chat, names, Math.floor(clock()) + 7 * 86400, codes, BigInt(POT) * UNIT, {
    price: BigInt(story.price) * UNIT,
    to: shop.publicKey(),
    words,
    seconds: 600, // long enough that reading slowly never costs anyone their vote
  });
  say('Two secret votes are going in…');
  const ahead = (await app.vote(shop, chat, 0, ...(await votes))).value;
  return { chat, me, codes, scope, poster, closes: ahead.closes, ahead };
}

export async function opening(root: HTMLElement, story = nextStory()): Promise<void> {
  root.innerHTML = frame('Jay, Sam, Noor, you', '<small>Jay, Sam and Noor are made up. The vote is real.</small>');
  const { want } = story,
    price = money(story.price),
    page = $('#chat'),
    chat = new ChatView($('#talk')),
    tray = $('#tray'),
    here = () => page.isConnected;
  // The buttons are there from the start, too faint to press, so nothing jumps when it's time to vote.
  tray.innerHTML = `<p class="wait" id="step"></p><div class="soon" inert>${ballots('Jay')}</div>`;
  const ready = setUp(story, (s) => {
    const step = page.querySelector('#step');
    if (step) step.textContent = s;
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
      const said = await chat.type(text, who, 500 + text.length * 16, sad && who === 'Jay');
      pop();
      await wait(240);
      for (const r of new Intl.Segmenter().segment(reactions)) {
        chat.react(said, r.segment);
        tick();
        await wait(260);
      }
      await wait(reading(text));
    }
  };

  await intro(story, page);
  if (!here()) return;
  await wait(350);
  pop();
  chat.say(story.opener, 'Jay');
  await wait(900);
  const picture = chat.want('Jay', want, price);
  await wait(1500);
  // If Stellar isn't ready yet they argue for as long as it needs, so there is never a loading screen.
  await talk(story.argument.slice(0, 1));
  if (!here()) return;
  chat.point(picture);
  squeak(5, 190);
  await wait(1200);
  await talk(story.argument.slice(1), (i) => !!broken || (!!real && i >= 1));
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
    await wait(500);
    pop();
    chat.secret(r.text, r.yes);
    await wait(reading(r.text));
  }
  const vote = () => {
    tray.innerHTML = `<div id="score"></div>${ballots('Jay')}`;
    $('#no').onclick = () => why(false);
    $('#yes').onclick = () => why(true);
    count();
  };
  const why = (yes: boolean) => {
    wake();
    burst($(yes ? '#yes' : '#no'), yes);
    tray.innerHTML = reasons(yes, story.serious ? 'kind' : 'jokes', now.ahead.replies);
    $('#back').onclick = vote;
    onReason(tray, (reply) => {
      picked = true;
      finish(yes, reply);
    });
  };
  let clockwork = 0;
  const count = () => {
    clearTimeout(clockwork);
    if (picked || !here()) return;
    const left = Math.max(0, now.closes - Math.floor(clock())),
      score = page.querySelector('#score');
    if (!left) {
      picked = true;
      return void finish(undefined);
    }
    if (score) {
      score.innerHTML = stake(
        want,
        price,
        'One yes, one no. You decide.',
        `${left > 60 ? 'Take your time.' : `${left}s left.`} If you say nothing, it’s a no.`,
      );
      if (left <= 10) {
        tick();
        $('.votes', page).classList.add('late');
      }
    }
    clockwork = window.setTimeout(count, 1000);
  };
  vote();
  chat.end('smooth');

  function failed(e: unknown): void {
    console.error(e);
    tray.innerHTML = `<p class="oops">${safe(explain(e))}</p><button class="go" id="retry">${solid('Try again', icon('again'))}</button>`;
    $('#retry').onclick = () => opening(root, story);
  }

  async function finish(yes: boolean | undefined, mine = 0): Promise<void> {
    tray.innerHTML = `<p class="wait" id="step">${yes === undefined ? 'Time’s up. Telling Stellar…' : 'Scratching your name out…'}</p>`;
    try {
      let done: Done<Ask>,
        tag = '';
      if (yes === undefined) {
        await wait(6000);
        done = await app.timeUp(now.poster, now.chat, 0);
      } else {
        const sealed = await secretVote(now.me, now.codes, now.scope, yes, mine, await files());
        tag = [...sealed.tag].map((b) => b.toString(16).padStart(2, '0')).join('');
        $('#step').textContent = 'Stellar is checking it…';
        done = await app.vote(now.poster, now.chat, 0, sealed);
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
    if (!ok && here()) await saved(page, want.face, price, story.saved);
    if (!here()) return;
    chat.focus(chat.answer(want, ok, ok ? `${price} went to the shop.` : `The ${price} ${story.kept}.`));
    chat.aside(
      `That really happened on Stellar. <a href="${receipt(done.hash)}" target="_blank" rel="noreferrer">Here’s the receipt</a>`,
    );
    await wait(1600);
    sad = !ok;
    const lines = ok ? story.yes : yes === undefined ? silence : story.no;
    await talk(lines.first);
    if (!here()) return;
    tray.innerHTML = `<p>They’re all looking at you.</p><div class="row"><button class="go" id="deny">${solid('Not me', innocent(myName()))}</button><button class="go" id="confess">${solid('It was me', guilty(myName()))}</button></div>`;
    const answer = (text: string, then: Line[]) => async () => {
      tray.innerHTML = '';
      pop(true);
      chat.focus(chat.mine(text));
      await wait(500);
      await talk(then);
      if (here()) last();
    };
    $('#deny').onclick = answer('not me', lines.denied);
    $('#confess').onclick = answer('it was me', lines.confessed);

    function last(): void {
      chat.aside(saw(yes, done, tag)).classList.add('saw');
      const more = serious.filter((s) => s !== story);
      tray.innerHTML = `<p><b>${story.serious ? 'Same secret vote, bigger reason.' : 'It’s not just for shopping.'}</b> Try ${more.length > 1 ? 'a serious one' : 'the other one'}:</p><div class="row">${more.map((s) => `<button class="go" data-try="${s.item}">${solid(s.serious!, thing(s.item))}</button>`).join('')}</div><div class="row"><a class="plain" href="#/new">${outlined('Start your own', icon('add'))}</a><button class="plain" id="again">${outlined(story.serious ? 'A silly one' : 'Again', icon('again'))}</button></div>`;
      for (const s of more) {
        load(`jay-${s.item}`);
        $(`[data-try=${s.item}]`).onclick = () => opening(root, s);
      }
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

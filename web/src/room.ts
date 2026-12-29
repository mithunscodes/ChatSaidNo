// A real chat of your own: invite friends, ask, vote, save.
import { Keypair } from '@stellar/stellar-sdk';
import { UNIT, clock, explain, stranger, syncClock, type Ask, type Chat } from './chain.ts';
import { ballots, burst, onReason, reasons } from './ballot.ts';
import { outlined, relabel, solid } from './buttons.ts';
import { app, files } from './demo.ts';
import { disguised, icon, itemFor } from './doodles.ts';
import { $, ChatView, NAMES, busy, frame, money, nameBox, safe, saved, scrawl, stake, type Thing } from './dom.ts';
import { load as reel } from './scene.ts';
import { hide, hideName, newFriend, readName, secretVote, unhide } from './secret.ts';
import { pop, wake } from './sound.ts';
import { keep, load, myName } from './store.ts';
import { anyReply, pretend, readReply } from './words.ts';

const units = (v: bigint) => Number(v / 10_000n) / 1000,
  link = (invite: string) => `${location.origin}${location.pathname}#/in/${invite}`;
const day = (t: number) => new Date(t * 1000).toLocaleDateString('en', { day: 'numeric', month: 'long' });
/** "3:45 PM", or "Saturday 3:45 PM" when that is not today. */
const moment = (t: number) => {
  const d = new Date(t * 1000),
    today = d.toDateString() === new Date().toDateString();
  return d.toLocaleString('en', { ...(!today && { weekday: 'long' }), hour: 'numeric', minute: '2-digit' });
};
const already = (e: unknown, what: RegExp) => {
  if (!what.test(explain(e))) throw e;
}; // it got through last time, only the answer was lost
const TIMES: [number, string][] = [
  [600, '10 minutes'],
  [3600, '1 hour'],
  [86400, '1 day'],
];
const FIVE = 'Five is best: if one of them hates fun, you only need three of the other four.';
const everyone = (n: string[]) => new Intl.ListFormat('en').format(n);
const canShare = matchMedia('(pointer: coarse)').matches && 'share' in navigator;
const FACES = ['🛍️', '👟', '🎧', '🎮', '🍕', '👗', '📱', '🎟️', '💄', '🪑', '🛵', '☕', '🧸'];

export async function room(root: HTMLElement, id: string, inviteFromLink?: string): Promise<void> {
  let mine = load(id),
    c: Chat;
  root.innerHTML = '<p class="loading">Opening the chat…</p>';
  const page = root.firstElementChild!;
  try {
    [c] = await Promise.all([app.chat(id), syncClock()]);
    if (!mine && inviteFromLink) mine = { invite: inviteFromLink };
  } catch (e) {
    root.innerHTML = `<p class="loading">${safe(explain(e))} <a href="#/">Go back</a></p>`;
    return;
  }
  if (!page.isConnected) return;
  if (!mine) {
    root.innerHTML = '<p class="loading">You need an invite to see this chat. <a href="#/">Go back</a></p>';
    return;
  }
  const me = mine,
    invite = Keypair.fromSecret(me.invite),
    key = invite.rawSecretKey(),
    owner = me.owner ? Keypair.fromSecret(me.owner) : undefined,
    friend = me.friend ? newFriend(me.friend) : undefined;
  if (inviteFromLink) history.replaceState(null, '', `#/chat/${id}`); // keep the key out of the address bar

  root.innerHTML = frame('', '');
  const screen = $('#chat'),
    chat = new ChatView($('#talk')),
    tray = $('#tray'),
    pin = $('#pin'),
    alive = () => screen.isConnected;
  tray.innerHTML = '<p class="wait">Catching up…</p>';
  const asks = new Map<number, { a: Ask; w?: Thing; shown: number; el?: boolean; ended?: boolean }>();
  files().catch(() => {}); // now, so a vote never waits for them
  let drawn = '',
    called = -1,
    choosing: { ask: number; yes: boolean } | undefined, // voted, but still picking what to say
    names: string[] = [],
    met = 0; // names[0] is the owner, names[1] the first friend
  const mySpot = () => (friend ? c.friends.findIndex((f) => f.join() === friend.code.join()) : -1),
    them = () => safe(names[0] ?? 'them');
  const inside = () => names.slice(1).map((n, i) => (i === mySpot() ? 'you' : n));

  const scopes = new Map<number, Promise<Uint8Array>>(),
    scope = (a: number) => {
      if (!scopes.has(a)) scopes.set(a, app.scope(id, a));
      return scopes.get(a)!;
    };
  const readable = (w?: Thing) => w ?? { item: 'something', excuse: '', face: '🛍️' };

  async function refresh(first = false): Promise<void> {
    c = await app.chat(id);
    const found = await Promise.all(
      Array.from({ length: c.asks }, (_, n) => n)
        .slice(-8)
        .filter((n) => {
          const k = asks.get(n);
          return !k || k.a.state === 'voting';
        })
        .map(async (n) => [n, await app.asked(id, n)] as const),
    );
    if (names.length !== c.friends.length + 1)
      names = await Promise.all((await app.names(id)).map((n) => readName(n, key)));
    if (!alive()) return;
    if (c.started && !met && names.length > 1) {
      chat.note(
        `In this chat: ${everyone(inside())}. Nobody can see how anyone votes.${friend ? ' Don’t know someone? They could be a fake friend, added to say yes.' : ''}`,
      );
      met = names.length;
    }
    for (met ||= 1; met < names.length; met++) {
      const who = inside()[met - 1];
      chat.joined(who === 'you' ? 'You' : who);
      if (!first) pop();
    }
    for (const [n, a] of found) {
      const k = asks.get(n) ?? { a, w: await unhide<Thing>(a.words, key), shown: 0 };
      asks.set(n, k);
      k.a = a;
      const w = readable(k.w);
      if (a.state === 'voting') reel(`saved-${itemFor(w.face) ?? 'bag'}`);
      if (!k.el) {
        chat.want(owner ? undefined : names[0], w, money(units(a.price)));
        if (!first) pop();
      }
      k.el = true;
      for (; k.shown < a.replies.length; k.shown++) {
        const r = readReply(a.replies[k.shown]);
        chat.secret(r.text, r.yes);
        if (!first) pop();
      }
      if (a.state !== 'voting' && !k.ended) {
        k.ended = true;
        const ok = a.state === 'bought';
        if (!first) {
          await scrawl(screen, ok);
          const price = money(units(a.price)),
            sofar = money(units(c.saved));
          if (!ok && alive())
            await saved(
              screen,
              w.face,
              price,
              `${owner ? 'Your friends just stopped you, and' : `You all just stopped ${them()}, and`} the money went into savings.${sofar === price ? '' : ` That’s ${sofar} saved so far.`}`,
            );
        }
        if (!alive()) return;
        const answer = chat.answer(
          w,
          ok,
          ok
            ? `${w.item}, ${money(units(a.price))}. Paid.`
            : `${w.item}, ${money(units(a.price))}. Went into savings instead.`,
        );
        if (!first) chat.focus(answer);
      }
    }
    draw();
  }

  function draw(force = false): void {
    const now = clock(),
      unlocked = now > c.until + 8, // Stellar's clock moves in steps of about five seconds
      open = [...asks].filter(([, k]) => k.a.state === 'voting'),
      late = open.filter(([, k]) => k.a.closes < now - 6),
      live = open.find(([n, k]) => k.a.closes >= now && !me.voted?.[n]);
    const look = JSON.stringify([
      c.started,
      c.friends.length,
      String(c.pot),
      String(c.saved),
      open.map(([n, k]) => [n, k.a.yes, k.a.no]),
      late.length,
      live?.[0],
      me.voted,
      mySpot(),
      unlocked,
    ]);
    if (look === drawn && !force) return;
    drawn = look;
    $('#who').textContent = [owner ? 'you' : names[0], ...inside()].join(', ');
    const home = c.started && unlocked && !c.pot && !c.saved && !open.length;
    document.title = live && mySpot() >= 0 ? '(1) Your vote is needed' : 'Chat Said No';
    const left = money(units(c.pot)),
      put = money(units(c.saved)),
      until = unlocked ? 'It’s unlocked now.' : `It’s locked until ${day(c.until)}.`;
    pin.innerHTML = `<p>${
      home
        ? 'All the money is back home.'
        : c.saved
          ? `<b class="kept">Your friends saved ${owner ? 'you' : them()} ${put}.</b> ${left} left in the pot. ${until}`
          : c.started
            ? `<b>${left} left in the pot.</b> ${until} Every no goes into savings.`
            : owner
              ? `<b>${left} in the pot.</b> ${until}`
              : `<b>${them()} put ${left} in a pot</b> and can’t spend it without asking the chat.`
    }</p>${owner && unlocked && c.pot + c.saved ? `<button class="go" id="home">${solid('Take it all home', icon('house'))}</button>` : home ? `<a class="go" href="#/new">${solid('Start a new chat', icon('add'))}</a>` : owner && !unlocked ? `<button class="plain" id="more-money">${outlined('Add 1,000', icon('coin'))}</button>` : ''}`;
    document.querySelector<HTMLButtonElement>('#more-money')?.addEventListener('click', (e) =>
      busy(e.currentTarget as HTMLButtonElement, 'Adding it…', async () => {
        await app.topUp(await stranger(), id, 1000n * UNIT);
        await refresh();
      }),
    );
    document.querySelector<HTMLButtonElement>('#home')?.addEventListener('click', (e) =>
      busy(e.currentTarget as HTMLButtonElement, 'Bringing it home…', async () => {
        await app.takeHome(owner!, id);
        await refresh();
      }),
    );
    if (!c.started) return owner ? gather() : arrive();
    if (late.length) {
      tray.innerHTML = `<p><b>Time’s up.</b></p><button class="go" id="late">${solid('See the answer', icon('eye'))}</button>`;
      $('#late').onclick = (e) =>
        busy(e.currentTarget as HTMLButtonElement, 'Silence means no…', async () => {
          await app.timeUp(await stranger(), id, late[0][0]);
          await refresh();
        });
      return;
    }
    if (live && mySpot() >= 0) return ballot(live[0], live[1].a, readable(live[1].w));
    if (owner) return composer(open[0]);
    tray.innerHTML = `<p>${mySpot() < 0 ? 'This chat started without you. You can watch, but not vote.' : open.length ? `Your vote is in. Nobody knows it was you. Voting ends ${moment(open[0][1].a.closes)}.` : `Waiting for ${them()} to want something. Keep this page open.`}</p>`;
  }

  function gather(): void {
    const short = Math.max(0, 3 - c.friends.length);
    tray.innerHTML = `<p>${!c.friends.length ? `<b>Nobody’s here yet.</b> You need three friends to start. ${FIVE}` : short ? `<b>${c.friends.length} in, ${short} to go.</b> ${FIVE}` : `<b>${c.friends.length} in.</b> Start now, or wait for more. Nobody can join once it starts.${c.friends.length < 5 ? ` ${FIVE}` : ''}`}</p>
      <div class="row"><button class="go" id="copy">${solid(canShare ? 'Send the invite' : 'Copy invite link', icon('plane'))}</button><button class="plain" id="pretend">${outlined('Add pretend friends', disguised())}</button></div>${short ? '' : `<button class="go wide" id="begin">${solid('Start')}</button>`}`;
    $('#copy').onclick = async () => {
      if (canShare)
        return void navigator
          .share({
            title: 'Chat Said No',
            text: 'Stop me buying dumb things. Your votes are secret, even from me.',
            url: link(me.invite),
          })
          .catch(() => {});
      try {
        await navigator.clipboard.writeText(link(me.invite));
        relabel($('#copy'), 'Copied!');
      } catch {
        prompt('Send this to your friends', link(me.invite));
      }
    };
    $('#pretend').onclick = (e) =>
      busy(e.currentTarget as HTMLButtonElement, 'They’re joining…', async () => {
        const poster = await stranger();
        for (let i = 0; i < Math.max(short, 1); i++) {
          const f = newFriend();
          await app.join(
            poster,
            invite,
            f.code,
            await hideName(pretend[(me.pretend?.length ?? 0) % pretend.length], key),
          );
          me.pretend = [...(me.pretend ?? []), f.secret];
          keep(id, me);
          await refresh();
        }
      });
    document.querySelector<HTMLButtonElement>('#begin')?.addEventListener('click', (e) =>
      busy(e.currentTarget as HTMLButtonElement, 'Locking the list…', async () => {
        await app.start(owner!, id);
        await refresh();
      }),
    );
  }

  function arrive(): void {
    if (mySpot() >= 0) {
      tray.innerHTML = `<p><b>You’re in. ${NAMES}</b> The chat starts when ${them()} says so. Don’t know someone here? They could be a fake friend, added to say yes.</p>`;
      return;
    }
    if (tray.querySelector('#name')) return; // someone else joined while you were typing
    tray.innerHTML = `<form id="enter" class="ask"><p><b>${them()} wants you to stop them buying dumb things.</b> ${NAMES}</p>${nameBox('Your name')}<button class="go wide" id="join">${solid('I’m in')}</button></form>`;
    $<HTMLFormElement>('#enter').onsubmit = (e) => {
      e.preventDefault();
      const name = myName($<HTMLInputElement>('#name').value.trim());
      busy($<HTMLButtonElement>('#join'), 'Joining…', async () => {
        const f = newFriend(me.friend);
        me.friend = f.secret;
        keep(id, me); // before posting, so a lost connection cannot lose your place
        await app
          .join(await stranger(), invite, f.code, await hideName(name, key))
          .catch((e) => already(e, /already in/));
        room(root, id);
      });
    };
  }

  function ballot(n: number, a: Ask, w: Thing): void {
    tray.innerHTML = `${stake(w, money(units(a.price)), `${a.yes} yes, ${a.no} no so far.`, `Nobody sees how you vote. Ends ${moment(a.closes)}.`)}${ballots(names[0])}`;
    const why = (yes: boolean) => {
      choosing = { ask: n, yes };
      tray.innerHTML = reasons(yes, 'both');
      $('#back').onclick = () => {
        choosing = undefined;
        ballot(n, a, w);
      };
      onReason(tray, (reply, b) =>
        busy(b, 'Scratching your name out…', async (say) => {
          const [at, poster] = await Promise.all([scope(n), stranger()]),
            v = await secretVote(friend!, c.friends, at, yes, reply, await files());
          say('Stellar is checking it…');
          await app.vote(poster, id, n, v).catch((e) => already(e, /already voted/));
          me.voted = { ...me.voted, [n]: true };
          keep(id, me);
          await refresh();
          draw(true);
        }).finally(() => {
          tray.querySelectorAll<HTMLButtonElement>('.reasons button, #back').forEach((x) => (x.disabled = false));
        }),
      );
    };
    // Somebody else's vote can redraw this while you are still picking.
    if (choosing?.ask === n) return why(choosing.yes);
    if (called !== n) chat.end('smooth'); // once per purchase, not every time somebody votes
    called = n;
    const pick = (yes: boolean) => (e: Event) => {
      wake();
      burst(e.currentTarget as HTMLElement, yes);
      why(yes);
    };
    $('#no').onclick = pick(false);
    $('#yes').onclick = pick(true);
  }

  function composer(waiting?: [number, { a: Ask; w?: Thing }]): void {
    if (waiting) {
      const [n, { a, w }] = waiting,
        used = me.nudged?.[n] ?? [];
      tray.innerHTML = `${stake(readable(w), money(units(a.price)), `${a.yes} yes, ${a.no} no so far.`, `You can’t see who. Ends ${moment(a.closes)}.`)}${me.pretend?.length ? `<button class="plain wide" id="nudge">${outlined('Make a friend vote', disguised())}</button>` : ''}`;
      document.querySelector<HTMLButtonElement>('#nudge')?.addEventListener('click', (e) =>
        busy(e.currentTarget as HTMLButtonElement, 'Someone is voting…', async () => {
          const left = me.pretend!.filter((s) => !used.includes(s)),
            who = left[Math.floor(Math.random() * left.length)];
          if (!who) throw new Error('All your pretend friends have voted. Real ones still can.');
          const yes = Math.random() < 0.4,
            [at, poster] = await Promise.all([scope(n), stranger()]);
          await app.vote(
            poster,
            id,
            n,
            await secretVote(newFriend(who), c.friends, at, yes, anyReply(yes), await files()),
          );
          me.nudged = { ...me.nudged, [n]: [...used, who] };
          keep(id, me);
          await refresh();
        }),
      );
      return;
    }
    if (c.pot < UNIT) {
      tray.innerHTML = '<p>The pot is empty, so there’s nothing to ask for.</p>';
      return;
    }
    let face = FACES[0];
    tray.innerHTML = `<form id="want" class="ask"><div class="faces" role="group" aria-label="Picture">${FACES.map((f, i) => `<button type="button" aria-pressed="${!i}" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="two"><input id="item" maxlength="40" placeholder="What is it?" aria-label="What is it?" required><input id="price" type="number" min="1" max="${Math.floor(units(c.pot))}" placeholder="How much?" aria-label="How much?" inputmode="numeric" required></div>
      <input id="excuse" maxlength="90" placeholder="Your excuse" aria-label="Your excuse" required>
      <label class="time">They have <select id="time">${TIMES.map(([s, t]) => `<option value="${s}">${t}</option>`).join('')}</select> to vote</label><button class="go wide" id="ask">${solid('Chat, should I buy this?')}</button></form>`;
    tray.querySelectorAll<HTMLButtonElement>('.faces button').forEach((b) => {
      b.onclick = () => {
        face = b.dataset.f!;
        tray.querySelectorAll('.faces button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
    $<HTMLFormElement>('#want').onsubmit = (e) => {
      e.preventDefault();
      const words: Thing = {
          item: $<HTMLInputElement>('#item').value.trim(),
          excuse: $<HTMLInputElement>('#excuse').value.trim(),
          face,
        },
        price = Math.round(+$<HTMLInputElement>('#price').value),
        seconds = +$<HTMLSelectElement>('#time').value;
      busy($<HTMLButtonElement>('#ask'), 'Asking the chat…', async () => {
        await app.ask(owner!, id, {
          price: BigInt(price) * UNIT,
          to: Keypair.fromSecret(me.shop!).publicKey(),
          words: await hide(words, key),
          seconds,
        });
        await refresh();
      });
    };
  }

  await refresh(true).catch((e) => {
    tray.innerHTML = `<p class="oops">${safe(explain(e))}</p>`;
  });
  chat.end();
  while (alive()) {
    await new Promise((r) => setTimeout(r, 4000));
    if (alive() && !document.hidden && !tray.querySelector('button:disabled:not(#ask)'))
      await refresh().catch(() => {});
  }
}

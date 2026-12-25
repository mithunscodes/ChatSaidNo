// A real chat of your own: invite friends, ask, vote, save.
import { Keypair } from '@stellar/stellar-sdk';
import { UNIT, clock, explain, stranger, syncClock, type Ask, type Chat } from './chain.ts';
import { app, files } from './demo.ts';
import { $, ChatView, NAMES, busy, money, nameBox, safe, stamp } from './dom.ts';
import { hide, hideName, newFriend, readName, secretVote, unhide } from './secret.ts';
import { chime, on, pop, slam } from './sound.ts';
import { keep, load, myName } from './store.ts';
import { NO, YES, blocked, anyReply, bought, pretend, readReply } from './words.ts';

type Words = { item: string; excuse: string; face: string };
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

  root.innerHTML = `<div class="stage room"><section class="pitch"><a class="mark" href="#/">Chat Said No</a><div id="info"></div></section>
    <section class="phone" id="phone"><header class="bar"><i class="face" id="badge" style="--c:#7c4dff"></i><div><b id="title">${owner ? 'your group chat' : 'the group chat'}</b><small id="who"></small></div><button class="mute" id="mute">${on ? 'Sound on' : 'Sound off'}</button></header><ol class="talk" id="talk" aria-live="polite"></ol><div class="tray" id="tray"><p class="score">Catching up…</p></div></section></div>`;
  const phone = $('#phone'),
    chat = new ChatView($('#talk')),
    tray = $('#tray'),
    info = $('#info'),
    alive = () => phone.isConnected;
  const asks = new Map<number, { a: Ask; w?: Words; shown: number; el?: HTMLElement; ended?: boolean }>();
  let drawn = '',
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
  const readable = (w?: Words) => w ?? { item: 'something', excuse: '', face: '🛍️' };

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
      chat.note(who === 'you' ? 'You joined' : `${who} joined`);
      if (!first) pop();
    }
    for (const [n, a] of found) {
      const k = asks.get(n) ?? { a, w: await unhide<Words>(a.words, key), shown: 0 };
      asks.set(n, k);
      k.a = a;
      if (!k.el) {
        const w = readable(k.w);
        k.el = chat.card(
          `<div class="buy"><span class="pic">${safe(w.face)}</span><div><b>${safe(w.item)}</b><strong>${money(units(a.price))}</strong>${w.excuse ? `<q>${safe(w.excuse)}</q>` : ''}</div></div>`,
        );
        if (!first) pop();
      }
      for (; k.shown < a.replies.length; k.shown++) {
        const r = readReply(a.replies[k.shown]);
        chat.secret(r.text, r.yes);
        if (!first) pop();
      }
      if (a.state !== 'voting' && !k.ended) {
        k.ended = true;
        const ok = a.state === 'bought',
          words = ok ? bought : blocked;
        chat.note(
          ok
            ? `Chat said yes. ${money(units(a.price))} was sent.`
            : `Chat said no. ${money(units(a.price))} went into savings.`,
        );
        if (!first) {
          ok ? chime() : slam();
          const s = stamp(phone, words.stamp, words.under, ok);
          setTimeout(() => s.remove(), 4200);
        }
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
    $('#who').textContent = c.friends.length ? inside().join(', ') : 'Nobody yet';
    if (!owner) $('#title').textContent = `${names[0]}’s group chat`;
    $('#badge').textContent = [...(names[0] ?? '?')][0];
    const empty = c.started && c.pot < UNIT && !open.length,
      home = c.started && unlocked && !c.pot && !c.saved && !open.length;
    document.title = live && mySpot() >= 0 ? '(1) Your vote is needed' : 'Chat Said No';
    info.innerHTML = `<h1>${home ? 'It’s all back home.' : c.saved ? `Your friends saved ${owner ? 'you' : them()} ${money(units(c.saved))}.` : c.started ? 'Every no goes into savings.' : owner ? 'Get your friends in.' : `${them()} needs someone to say no.`}</h1>
      <dl class="sums"><div><dt>Left in the pot</dt><dd>${money(units(c.pot))}</dd></div><div><dt>Saved by friends</dt><dd>${money(units(c.saved))}</dd></div></dl><p>${unlocked ? 'Unlocked.' : `Unlocks on ${day(c.until)}.`}${owner && !unlocked && !empty ? ' <button class="quiet" id="more-money">Add 1,000</button>' : ''}</p>
      ${owner && unlocked && c.pot + c.saved ? '<button class="go" id="home">Take it all home</button>' : home ? '<a class="go" href="#/new">Start a new chat</a>' : owner && empty && !unlocked ? '<button class="go" id="more-money">Add 1,000 to the pot</button>' : ''}`;
    document.querySelector<HTMLButtonElement>('#more-money')?.addEventListener('click', (e) =>
      busy(e.target as HTMLButtonElement, 'Adding it…', async () => {
        await app.topUp(await stranger(), id, 1000n * UNIT);
        await refresh();
      }),
    );
    document.querySelector<HTMLButtonElement>('#home')?.addEventListener('click', (e) =>
      busy(e.target as HTMLButtonElement, 'Bringing it home…', async () => {
        await app.takeHome(owner!, id);
        await refresh();
      }),
    );
    if (!c.started) return owner ? gather() : arrive();
    if (late.length) {
      tray.innerHTML = '<button class="go" id="late">Time’s up. See the answer</button>';
      $('#late').onclick = (e) =>
        busy(e.target as HTMLButtonElement, 'Silence means no…', async () => {
          await app.timeUp(await stranger(), id, late[0][0]);
          await refresh();
        });
      return;
    }
    if (live && mySpot() >= 0) return ballot(live[0], live[1].a);
    if (owner) return composer(open[0]);
    tray.innerHTML = `<p class="score">${mySpot() < 0 ? 'This chat started without you. You can watch, but not vote.' : open.length ? `Your vote is in. Nobody knows it was you. Voting ends at ${moment(open[0][1].a.closes)}.` : `Waiting for ${them()} to want something. Keep this page open.`}</p>`;
  }

  function gather(): void {
    const short = Math.max(0, 3 - c.friends.length);
    tray.innerHTML = `<p class="score"><b>${c.friends.length} in.</b> ${short ? `You need ${short} more.` : 'You can start, or wait for more.'} Four or more keeps votes properly secret.</p>
      <div class="row"><button class="go" id="copy">${canShare ? 'Send the invite' : 'Copy invite link'}</button><button class="next" id="pretend">Add pretend friends</button></div>${short ? '' : '<button class="go wide" id="begin">Start. No more friends after this</button>'}`;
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
        $('#copy').textContent = 'Copied. Send it to them';
      } catch {
        prompt('Send this to your friends', link(me.invite));
      }
    };
    $('#pretend').onclick = (e) =>
      busy(e.target as HTMLButtonElement, 'They’re joining…', async () => {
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
      busy(e.target as HTMLButtonElement, 'Locking the list…', async () => {
        await app.start(owner!, id);
        await refresh();
      }),
    );
  }

  function arrive(): void {
    if (mySpot() >= 0) {
      tray.innerHTML = `<p class="score"><b>You’re in. ${NAMES}</b> The chat starts when ${them()} says so. Don’t know someone here? They could be a fake friend, added to say yes.</p>`;
      return;
    }
    if (tray.querySelector('#name')) return; // someone else joined while you were typing
    tray.innerHTML = `<form id="enter" class="want"><p class="score"><b>${them()} wants you to stop them buying dumb things.</b> ${NAMES}</p>${nameBox('Your name')}<button class="go wide" id="join">I’m in</button></form>`;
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

  function ballot(n: number, a: Ask): void {
    tray.innerHTML = `<p class="score"><b>${a.yes} yes, ${a.no} no.</b> Your vote is secret. Ends at ${moment(a.closes)}.</p><div class="votes"><button class="no" id="no">${NO}</button><button class="yes" id="yes">${YES}</button></div>`;
    const cast = (yes: boolean) => (e: Event) =>
      busy(e.target as HTMLButtonElement, 'Locking your vote…', async (say) => {
        const [at, poster] = await Promise.all([scope(n), stranger()]),
          v = await secretVote(friend!, c.friends, at, yes, anyReply(yes), await files());
        say('Stellar is checking it…');
        await app.vote(poster, id, n, v).catch((e) => already(e, /already voted/));
        me.voted = { ...me.voted, [n]: true };
        keep(id, me);
        await refresh();
        draw(true);
      });
    $('#no').onclick = cast(false);
    $('#yes').onclick = cast(true);
  }

  function composer(waiting?: [number, { a: Ask }]): void {
    if (waiting) {
      const [n, { a }] = waiting,
        used = me.nudged?.[n] ?? [];
      tray.innerHTML = `<p class="score"><b>${a.yes} yes, ${a.no} no.</b> You can’t see who. Ends at ${moment(a.closes)}.</p>${me.pretend?.length ? '<button class="next wide" id="nudge">Let a pretend friend vote</button>' : ''}`;
      document.querySelector<HTMLButtonElement>('#nudge')?.addEventListener('click', (e) =>
        busy(e.target as HTMLButtonElement, 'Someone is voting…', async () => {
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
      tray.innerHTML = '<p class="score">The pot is empty, so there’s nothing to ask for.</p>';
      return;
    }
    let face = FACES[0];
    tray.innerHTML = `<form id="want" class="want"><div class="faces" role="group" aria-label="Picture">${FACES.map((f, i) => `<button type="button" aria-pressed="${!i}" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="two"><input id="item" maxlength="40" placeholder="What is it?" aria-label="What is it?" required><input id="price" type="number" min="1" max="${Math.floor(units(c.pot))}" placeholder="How much?" aria-label="How much?" inputmode="numeric" required></div>
      <input id="excuse" maxlength="90" placeholder="Your excuse" aria-label="Your excuse" required>
      <label class="time">They have <select id="time">${TIMES.map(([s, t]) => `<option value="${s}">${t}</option>`).join('')}</select> to vote</label><button class="go wide" id="ask">Chat, should I buy this?</button></form>`;
    tray.querySelectorAll<HTMLButtonElement>('.faces button').forEach((b) => {
      b.onclick = () => {
        face = b.dataset.f!;
        tray.querySelectorAll('.faces button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
    $<HTMLFormElement>('#want').onsubmit = (e) => {
      e.preventDefault();
      const words: Words = {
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
  while (alive()) {
    await new Promise((r) => setTimeout(r, 4000));
    if (alive() && !document.hidden && !tray.querySelector('button:disabled:not(#ask)'))
      await refresh().catch(() => {});
  }
}

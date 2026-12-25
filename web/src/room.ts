// A real chat of your own: invite friends, ask, vote, save.
import { Keypair } from '@stellar/stellar-sdk';
import { UNIT, clock, explain, stranger, syncClock, type Ask, type Chat } from './chain.ts';
import { app, files } from './demo.ts';
import { $, ChatView, money, safe, stamp } from './dom.ts';
import { NAME_LENGTH, hide, hideName, newFriend, readName, secretVote, unhide } from './secret.ts';
import { chime, pop, slam, wake } from './sound.ts';
import { keep, load, mineList, myName, type Mine } from './store.ts';
import { NO, YES, blocked, anyReply, bought, pretend, readReply } from './words.ts';

type Words = { item: string; excuse: string; face: string };
const units = (v: bigint) => Number(v / 10_000n) / 1000, link = (invite: string) => `${location.origin}${location.pathname}#/in/${invite}`;
const day = (t: number) => new Date(t * 1000).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
const everyone = (n: string[]) => new Intl.ListFormat('en').format(n);
const nameBox = (label: string) => `<label>${label}<input id="name" maxlength="${NAME_LENGTH}" value="${safe(myName())}" placeholder="Your name" autocomplete="nickname" required></label>`;
const FACES = ['🛍️', '👟', '🎧', '🎮', '🍕', '👗', '📱', '🎟️', '💄', '🪑', '🛵', '☕', '🧸'];

/** Run something slow behind a button and say, in plain words, what is happening or went wrong. */
async function busy(b: HTMLButtonElement, doing: string, job: (say: (s: string) => void) => Promise<void>): Promise<void> {
  const was = b.textContent!;
  wake();
  b.disabled = true;
  b.textContent = doing;
  document.querySelector('.oops')?.remove();
  try { await job(s => { b.textContent = s; }); } catch (e) { console.error(e); b.insertAdjacentHTML('afterend', `<p class="oops">${safe(explain(e))}</p>`); }
  if (b.isConnected) { b.disabled = false; b.textContent = was; }
}

export function start(root: HTMLElement): void {
  const old = mineList();
  root.innerHTML = `<div class="stage"><section class="pitch"><a class="mark" href="#/">Chat Said No</a><h1>Put your money where your friends can see it.</h1><p>You can’t spend any of it without asking. More than half of them have to say yes, and silence means no.</p>
    ${old.length ? `<p class="old">Your chats: ${old.map((c, i) => `<a href="#/chat/${c}">chat ${i + 1}</a>`).join(' ')}</p>` : ''}</section>
    <form class="phone sheet" id="form"><h2>New chat</h2>
      ${nameBox('What do your friends call you?')}
      <label>How much goes in the pot?<input id="amount" type="number" min="1" max="9000" value="5000" inputmode="numeric" required></label>
      <fieldset><legend>When do you get back whatever’s left?</legend>${[[1, 'Tomorrow'], [7, 'In a week'], [30, 'In a month']].map(([d, t], i) => `<label class="pick"><input type="radio" name="days" value="${d}"${i === 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
      <button class="go" id="open">Start the chat</button><p class="hint">This uses free test money on Stellar’s test network. Until that date, nobody can take the pot out, not even you.</p></form></div>`;
  $<HTMLFormElement>('#form').onsubmit = e => {
    e.preventDefault();
    const name = myName($<HTMLInputElement>('#name').value.trim()), amount = Math.round(+$<HTMLInputElement>('#amount').value), days = +$<HTMLInputElement>('[name=days]:checked').value;
    busy($<HTMLButtonElement>('#open'), 'Getting you test money…', async say => {
      const [owner, shop] = await Promise.all([stranger(), stranger(), syncClock()]), invite = Keypair.random(), chat = invite.publicKey();
      say('Opening the chat…');
      await app.open(owner, chat, await hideName(name, invite.rawSecretKey()), Math.floor(clock()) + days * 86400);
      const mine: Mine = { invite: invite.secret(), owner: owner.secret(), shop: shop.secret() };
      keep(chat, mine);
      say('Filling the pot…');
      await app.topUp(owner, chat, BigInt(amount) * UNIT);
      location.hash = `#/chat/${chat}`;
    });
  };
}

export async function room(root: HTMLElement, id: string, inviteFromLink?: string): Promise<void> {
  let mine = load(id), c: Chat;
  root.innerHTML = '<p class="loading">Opening the chat…</p>';
  const page = root.firstElementChild!;
  try {
    [c] = await Promise.all([app.chat(id), syncClock()]);
    if (!mine && inviteFromLink) mine = { invite: inviteFromLink };
  } catch (e) { root.innerHTML = `<p class="loading">${safe(explain(e))} <a href="#/">Go back</a></p>`; return; }
  if (!page.isConnected) return;
  if (!mine) { root.innerHTML = '<p class="loading">You need an invite to see this chat. <a href="#/">Go back</a></p>'; return; }
  const me = mine, invite = Keypair.fromSecret(me.invite), key = invite.rawSecretKey(), owner = me.owner ? Keypair.fromSecret(me.owner) : undefined, friend = me.friend ? newFriend(me.friend) : undefined;
  if (inviteFromLink) history.replaceState(null, '', `#/chat/${id}`); // keep the key out of the address bar

  root.innerHTML = `<div class="stage room"><section class="pitch"><a class="mark" href="#/">Chat Said No</a><div id="info"></div></section>
    <section class="phone" id="phone"><header class="bar"><i class="face" id="badge" style="--c:#7c4dff"></i><div><b id="title">${owner ? 'your group chat' : 'the group chat'}</b><small id="who"></small></div></header><ol class="talk" id="talk" aria-live="polite"></ol><div class="tray" id="tray"><p class="score">Catching up…</p></div></section></div>`;
  const phone = $('#phone'), chat = new ChatView($('#talk')), tray = $('#tray'), info = $('#info'), alive = () => phone.isConnected;
  const asks = new Map<number, { a: Ask; w?: Words; shown: number; el?: HTMLElement; ended?: boolean }>();
  let drawn = '', names: string[] = [], met = 0; // names[0] is the owner, names[1] the first friend
  const mySpot = () => friend ? c.friends.findIndex(f => f.join() === friend.code.join()) : -1, them = () => safe(names[0] ?? 'them');
  const inside = () => names.slice(1).map((n, i) => (i === mySpot() ? 'you' : n));

  const scopes = new Map<number, Promise<Uint8Array>>(), scope = (a: number) => { if (!scopes.has(a)) scopes.set(a, app.scope(id, a)); return scopes.get(a)!; };
  const readable = (w?: Words) => w ?? { item: 'something', excuse: '', face: '🛍️' };

  async function refresh(first = false): Promise<void> {
    c = await app.chat(id);
    const found = await Promise.all(Array.from({ length: c.asks }, (_, n) => n).slice(-8).filter(n => { const k = asks.get(n); return !k || k.a.state === 'voting'; }).map(async n => [n, await app.asked(id, n)] as const));
    if (names.length !== c.friends.length + 1) names = await Promise.all((await app.names(id)).map(n => readName(n, key)));
    if (!alive()) return;
    if (c.started && !met && names.length > 1) { chat.note(`In this chat: ${everyone(inside())}.${friend ? ' Don’t know someone? They could be a fake friend, added to say yes.' : ''}`); met = names.length; }
    for (met ||= 1; met < names.length; met++) { const who = inside()[met - 1]; chat.note(who === 'you' ? 'You joined' : `${who} joined`); if (!first) pop(); }
    for (const [n, a] of found) {
      const k = asks.get(n) ?? { a, w: await unhide<Words>(a.words, key), shown: 0 };
      asks.set(n, k);
      k.a = a;
      if (!k.el) { const w = readable(k.w); k.el = chat.card(`<div class="buy"><span class="pic">${safe(w.face)}</span><div><b>${safe(w.item)}</b><strong>${money(units(a.price))}</strong>${w.excuse ? `<q>${safe(w.excuse)}</q>` : ''}</div></div>`); if (!first) pop(); }
      for (; k.shown < a.replies.length; k.shown++) { const r = readReply(a.replies[k.shown]); chat.secret(r.text, r.yes); if (!first) pop(); }
      if (a.state !== 'voting' && !k.ended) {
        k.ended = true;
        const ok = a.state === 'bought', words = ok ? bought : blocked;
        chat.note(ok ? `Chat said yes. ${money(units(a.price))} was sent.` : `Chat said no. ${money(units(a.price))} went into savings.`);
        if (!first) { ok ? chime() : slam(); const s = stamp(phone, words.stamp, words.under, ok); setTimeout(() => s.remove(), 4200); }
      }
    }
    draw();
  }

  function draw(force = false): void {
    const now = clock(), open = [...asks].filter(([, k]) => k.a.state === 'voting'), late = open.filter(([, k]) => k.a.closes < now - 6), live = open.find(([n, k]) => k.a.closes >= now && !me.voted?.[n]);
    const look = JSON.stringify([c.started, c.friends.length, String(c.pot), String(c.saved), open.map(([n, k]) => [n, k.a.yes, k.a.no]), late.length, live?.[0], me.voted, !!me.friend, now > c.until]);
    if (look === drawn && !force) return;
    drawn = look;
    $('#who').textContent = c.friends.length ? inside().join(', ') : 'Nobody yet';
    if (!owner) $('#title').textContent = `${names[0]}’s group chat`;
    $('#badge').textContent = [...names[0] ?? '?'][0];
    info.innerHTML = `<h1>${c.saved ? `Your friends saved ${owner ? 'you' : them()} ${money(units(c.saved))}.` : c.started ? 'Every no goes into savings.' : owner ? 'Get your friends in.' : `${them()} needs someone to say no.`}</h1>
      <dl class="sums"><div><dt>Left in the pot</dt><dd>${money(units(c.pot))}</dd></div><div><dt>Saved by friends</dt><dd>${money(units(c.saved))}</dd></div></dl><p>Unlocks on ${day(c.until)}.</p>
      ${owner && now >= c.until && c.pot + c.saved ? '<button class="go" id="home">Take it all home</button>' : ''}`;
    document.querySelector<HTMLButtonElement>('#home')?.addEventListener('click', e => busy(e.target as HTMLButtonElement, 'Bringing it home…', async () => { await app.takeHome(owner!, id); await refresh(); }));
    if (!c.started) return owner ? gather() : arrive();
    if (late.length) { tray.innerHTML = '<button class="go" id="late">Time’s up. See the answer</button>'; $('#late').onclick = e => busy(e.target as HTMLButtonElement, 'Silence means no…', async () => { await app.timeUp(await stranger(), id, late[0][0]); await refresh(); }); return; }
    if (live && friend && c.friends.some(f => f.join() === friend.code.join())) return ballot(live[0], live[1].a);
    if (owner) return composer(open.length > 0, open[0]?.[0]);
    tray.innerHTML = `<p class="score">${open.length ? 'Your vote is in. Nobody knows it was you.' : 'Waiting for them to want something.'}</p>`;
  }

  function gather(): void {
    const short = Math.max(0, 3 - c.friends.length);
    tray.innerHTML = `<p class="score"><b>${c.friends.length} in.</b> ${short ? `You need ${short} more.` : 'You can start, or wait for more.'} Four or more keeps votes properly secret.</p>
      <div class="row"><button class="go" id="copy">Copy invite link</button><button class="next" id="pretend">Add pretend friends</button></div>${short ? '' : '<button class="go wide" id="begin">Start. No more friends after this</button>'}`;
    $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(link(me.invite)); $('#copy').textContent = 'Copied. Send it to them'; } catch { prompt('Send this to your friends', link(me.invite)); } };
    $('#pretend').onclick = e => busy(e.target as HTMLButtonElement, 'They’re joining…', async () => {
      const poster = await stranger();
      for (let i = 0; i < Math.max(short, 1); i++) { const f = newFriend(); await app.join(poster, invite, f.code, await hideName(pretend[(me.pretend?.length ?? 0) % pretend.length], key)); me.pretend = [...me.pretend ?? [], f.secret]; keep(id, me); await refresh(); }
    });
    document.querySelector<HTMLButtonElement>('#begin')?.addEventListener('click', e => busy(e.target as HTMLButtonElement, 'Locking the list…', async () => { await app.start(owner!, id); await refresh(); }));
  }

  function arrive(): void {
    if (friend) { tray.innerHTML = `<p class="score"><b>You’re in.</b> The chat starts when ${them()} says so. Don’t know someone here? They could be a fake friend, added to say yes.</p>`; return; }
    if (tray.querySelector('#name')) return; // someone else joined while you were typing
    tray.innerHTML = `<form id="enter" class="want"><p class="score"><b>${them()} wants you to stop them buying dumb things.</b> Your votes are always secret, even from ${them()}.</p>${nameBox('Your name, so everyone knows who’s here')}<button class="go wide" id="join">I’m in</button></form>`;
    $<HTMLFormElement>('#enter').onsubmit = e => { e.preventDefault(); const name = myName($<HTMLInputElement>('#name').value.trim()); busy($<HTMLButtonElement>('#join'), 'Joining…', async () => {
      const f = newFriend();
      await app.join(await stranger(), invite, f.code, await hideName(name, key));
      me.friend = f.secret;
      keep(id, me);
      room(root, id);
    }); };
  }

  function ballot(n: number, a: Ask): void {
    tray.innerHTML = `<p class="score"><b>${a.yes} yes, ${a.no} no.</b> Your vote is secret.</p><div class="votes"><button class="no" id="no">${NO}</button><button class="yes" id="yes">${YES}</button></div>`;
    const cast = (yes: boolean) => (e: Event) => busy(e.target as HTMLButtonElement, 'Locking your vote…', async say => {
      const [at, poster] = await Promise.all([scope(n), stranger()]), v = await secretVote(friend!, c.friends, at, yes, anyReply(yes), await files());
      say('Stellar is checking it…');
      await app.vote(poster, id, n, v);
      me.voted = { ...me.voted, [n]: true };
      keep(id, me);
      await refresh();
      draw(true);
    });
    $('#no').onclick = cast(false);
    $('#yes').onclick = cast(true);
  }

  function composer(waiting: boolean, n?: number): void {
    if (waiting) {
      tray.innerHTML = `<p class="score">They’re voting. You can’t see who.</p>${me.pretend?.length ? '<button class="next wide" id="nudge">Let a pretend friend vote</button>' : ''}`;
      document.querySelector<HTMLButtonElement>('#nudge')?.addEventListener('click', e => busy(e.target as HTMLButtonElement, 'Someone is voting…', async () => {
        const left = me.pretend!.filter(s => !used(n!).includes(s)), who = left[Math.floor(Math.random() * left.length)];
        if (!who) throw new Error('All your pretend friends have voted. Real ones still can.');
        const yes = Math.random() < 0.4, [at, poster] = await Promise.all([scope(n!), stranger()]);
        await app.vote(poster, id, n!, await secretVote(newFriend(who), c.friends, at, yes, anyReply(yes), await files()));
        spent.set(n!, [...used(n!), who]);
        await refresh();
      }));
      return;
    }
    let face = FACES[0];
    tray.innerHTML = `<form id="want" class="want"><div class="faces" role="group" aria-label="Picture">${FACES.map((f, i) => `<button type="button" aria-pressed="${!i}" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="two"><input id="item" maxlength="40" placeholder="What is it?" aria-label="What is it?" required><input id="price" type="number" min="1" max="${Math.floor(units(c.pot))}" placeholder="How much?" aria-label="How much?" inputmode="numeric" required></div>
      <input id="excuse" maxlength="90" placeholder="Your excuse" aria-label="Your excuse" required><button class="go wide" id="ask"${c.pot < UNIT ? ' disabled' : ''}>Chat, should I buy this?</button></form>`;
    tray.querySelectorAll<HTMLButtonElement>('.faces button').forEach(b => { b.onclick = () => { face = b.dataset.f!; tray.querySelectorAll('.faces button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
    $<HTMLFormElement>('#want').onsubmit = e => {
      e.preventDefault();
      const words: Words = { item: $<HTMLInputElement>('#item').value.trim(), excuse: $<HTMLInputElement>('#excuse').value.trim(), face }, price = Math.round(+$<HTMLInputElement>('#price').value);
      busy($<HTMLButtonElement>('#ask'), 'Asking the chat…', async () => { await app.ask(owner!, id, { price: BigInt(price) * UNIT, to: Keypair.fromSecret(me.shop!).publicKey(), words: await hide(words, key), seconds: 600 }); await refresh(); });
    };
  }
  const spent = new Map<number, string[]>(), used = (n: number) => spent.get(n) ?? [];

  await refresh(true).catch(e => { tray.innerHTML = `<p class="oops">${safe(explain(e))}</p>`; });
  while (alive()) { await new Promise(r => setTimeout(r, 4000)); if (alive() && !document.hidden && !tray.querySelector('button:disabled:not(#ask)')) await refresh().catch(() => {}); }
}

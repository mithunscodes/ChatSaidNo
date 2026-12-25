// A whole chat on live testnet: invites, one blocked purchase, one bought, and every cheat we could think of.
// Usage: npm run check:testnet   (makes its own throwaway wallets)
import { readFileSync } from 'node:fs';
import { Keypair } from '@stellar/stellar-sdk';
import { ChatSaidNo, UNIT, stranger, receipt, explain } from '../web/src/chain.ts';
import { newFriend, secretVote, hide, hideName, readName, unhide } from '../web/src/secret.ts';
const { contract } = JSON.parse(readFileSync(new URL('../web/src/address.json', import.meta.url))),
  app = new ChatSaidNo(contract),
  files = { wasm: 'web/public/semaphore-4.wasm', zkey: 'web/public/semaphore-4.zkey' };

let bad = 0;
const say = (ok, ...t) => {
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', ...t);
  },
  no = async (want, what, job) => {
    const got = await job().then(() => 'IT WAS ALLOWED', explain);
    say(want.test(got), `${what}: ${got}`);
  };

// Everyone joins in the same second, the way a real group chat does.
const [owner, shop, ...posters] = await Promise.all(Array.from({ length: 6 }, stranger)),
  invite = Keypair.random(),
  secret = invite.rawSecretKey(),
  called = ['Ana', 'Ben', 'Cy', 'Dee'],
  friends = called.map(() => newFriend()),
  nosy = newFriend(),
  now = Math.floor(Date.now() / 1000),
  chat = invite.publicKey(),
  name = (n) => hideName(n, secret);
await app.open(owner, chat, await name('Jay'), now + 7 * 86400);
await Promise.all(friends.slice(0, 3).map(async (f, i) => app.join(posters[i], invite, f.code, await name(called[i]))));
say((await app.chat(chat)).friends.length === 3, 'three friends joining at the same moment all get in');
await no(/invit|sign|crypto|trap|error/i, 'joining with a made-up invite', async () =>
  app.join(
    posters[0],
    { rawPublicKey: () => invite.rawPublicKey(), sign: (m) => Keypair.random().sign(m) },
    nosy.code,
    await name('Nosy'),
  ),
);
const honest = await name('Stranger'),
  swapped = await name('Best friend');
await no(/invit|sign|crypto|trap|error/i, 'swapping the name on an invite', () =>
  app.join(
    posters[0],
    {
      rawPublicKey: () => invite.rawPublicKey(),
      sign: (m) => invite.sign(new Uint8Array([...m.slice(0, -swapped.length), ...honest])),
    },
    nosy.code,
    swapped,
  ),
);
const locked = await app.names(chat);
say(
  (await Promise.all(locked.map((n) => readName(n, secret)))).sort().join() === 'Ana,Ben,Cy,Jay',
  'friends can read who is in the chat',
);
say(
  (await Promise.all(locked.map((n) => readName(n, Keypair.random().rawSecretKey())))).every((n) => n === 'No name') &&
    new Set(locked.map((n) => n.length)).size === 1,
  'nobody else can, and every locked name is the same length',
);
say((await readName(await name('\u200b\u3164 '), secret)) === 'No name', 'an invisible name shows as No name');

// The pot, and a purchase that gets blocked.
await app.start(owner, chat);
await no(/already started/, 'joining after the start', () => app.join(posters[0], invite, friends[3].code, honest));
await app.topUp(owner, chat, 5000n * UNIT);
say((await app.chat(chat)).pot === 5000n * UNIT, '5,000 in the pot, 3 friends');
const buy = async (price, item, excuse) => {
  const id = (
    await app.ask(owner, chat, {
      price: price * UNIT,
      to: shop.publicKey(),
      words: await hide({ item, excuse }, secret),
      seconds: 300,
    })
  ).value;
  return { id, scope: await app.scope(chat, id), codes: (await app.chat(chat)).friends };
};
const vote = (a, who, yes, reply = 0) => secretVote(who, a.codes, a.scope, yes, reply, files);
const one = await buy(2400n, 'Sneakers', 'I had a hard week'),
  seen = await app.asked(chat, one.id);
say((await unhide(seen.words, secret))?.item === 'Sneakers', 'friends can read what it is');
say((await unhide(seen.words, Keypair.random().rawSecretKey())) === undefined, 'nobody else can');
const v1 = await vote(one, friends[0], false, 3),
  r1 = await app.vote(posters[1], chat, one.id, v1);
say(
  r1.value.no === 1 && r1.value.replies[0] === 3,
  `secret no counted | ${(r1.instructions / 1e6).toFixed(1)}M of 400M, fee ${r1.fee} XLM`,
  receipt(r1.hash),
);
await no(/already voted/, 'voting twice', async () =>
  app.vote(posters[2], chat, one.id, await vote(one, friends[0], true)),
);
await no(/one of the friends/, 'flipping someone’s vote', async () =>
  app.vote(posters[2], chat, one.id, { ...(await vote(one, friends[1], false)), yes: true }),
);
await no(/one of the friends/, 'an outsider voting', async () =>
  app.vote(
    posters[2],
    chat,
    one.id,
    await secretVote(nosy, [nosy.code, ...one.codes.slice(1)], one.scope, true, 0, files),
  ),
);
const r2 = await app.vote(posters[2], chat, one.id, await vote(one, friends[2], false));
say(r2.value.state === 'blocked', 'second no: BLOCKED', receipt(r2.hash));
const c1 = await app.chat(chat);
say(c1.saved === 2400n * UNIT && c1.pot === 2600n * UNIT, `saved ${c1.saved / UNIT}, pot ${c1.pot / UNIT}`);

// A purchase that goes through, with both votes in one bundle.
const two = await buy(300n, 'Concert ticket', 'they never play here');
await no(/one of the friends/, 'reusing an old vote', () => app.vote(posters[3], chat, two.id, v1));
const r3 = await app.vote(
  posters[3],
  chat,
  two.id,
  await vote(two, friends[1], true),
  await vote(two, friends[0], true),
);
say(
  r3.value.state === 'bought',
  `two yeses posted together: BOUGHT | ${(r3.instructions / 1e6).toFixed(1)}M`,
  receipt(r3.hash),
);

// Two friends tapping no in the same second, from different phones.
const three = await buy(100n, 'Bubble tea', 'emotional support');
const rush = await Promise.all(
  [0, 2].map(async (i) => app.vote(posters[i], chat, three.id, await vote(three, friends[i], false))),
);
say(
  rush.some((r) => r.value.state === 'blocked'),
  'two votes at the same moment both count',
);

await no(/locked until/, 'taking the savings early', () => app.takeHome(owner, chat));
await no(/not enough money/, 'asking for more than the pot', () => buy(9000n, 'Car', 'please'));

// Many chats at once, and the shortcut the page uses.
const crowd = await Promise.all(
  friends.slice(0, 3).map(async () => {
    const w = await stranger(),
      k = Keypair.random();
    await app.openAgain(
      w,
      k.publicKey(),
      Array(5).fill(new Uint8Array(1)),
      now + 86400,
      friends.map((f) => f.code),
      50n * UNIT,
      { price: 5n * UNIT, to: shop.publicKey(), words: new Uint8Array(1), seconds: 60 },
    );
    return k.publicKey();
  }),
);
say(
  (await Promise.all(crowd.map((c) => app.chat(c)))).every((c) => c.pot === 45n * UNIT),
  'three people opening chats at the same moment all get one',
);
say(
  Buffer.from(await app.scope(chat, 1)).equals(Buffer.from(await app.scopeOnStellar(chat, 1))),
  'the page and the contract tie votes to the same number',
);
console.log(bad ? `\n${bad} PROBLEMS` : '\nEverything works.');
process.exit(bad ? 1 : 0);

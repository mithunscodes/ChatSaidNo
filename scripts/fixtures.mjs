// Makes real secret votes for the contract tests, with the same library the web page uses.
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { generateProof } from '@semaphore-protocol/proof';
import { Address, Keypair } from '@stellar/stellar-sdk';
const CONTRACT = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'; // the tests register the contract here
const CHAT = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 9)).rawPublicKey(); // and use this invite key
const files = { wasm: 'web/public/semaphore-4.wasm', zkey: 'web/public/semaphore-4.zkey' };
const hex = (n) => BigInt(n).toString(16).padStart(64, '0'),
  friends = ['ana', 'ben', 'cy', 'dee', 'eli'].map((n) => new Identity(n)),
  outsider = new Identity('nosy');
const group = new Group(friends.map((f) => f.commitment)),
  fake = new Group([outsider, ...friends.slice(1)].map((f) => f.commitment));
const scope = (ask) => {
  const n = Buffer.alloc(4);
  n.writeUInt32BE(ask);
  return BigInt(
    '0x' +
      createHash('sha256')
        .update(Buffer.concat([Buffer.from(new Address(CONTRACT).toScVal().toXDR()), CHAT, n]))
        .digest('hex')
        .slice(0, 62),
  );
};
const lines = [`friends|${friends.map((f) => hex(f.commitment)).join(',')}`, `group|${hex(group.root)}`];
const add = async (name, who, ask, yes, reply, g = group) => {
  const p = await generateProof(who, g, reply * 2 + +yes, scope(ask), 4, files);
  lines.push(
    `${name}|${hex(p.nullifier)}|${hex(p.points[0])}${hex(p.points[1])}|${p.points.slice(2, 6).map(hex).join('')}|${hex(p.points[6])}${hex(p.points[7])}`,
  );
};
for (const ask of [0, 1])
  for (const [i, f] of friends.entries())
    for (const yes of [true, false]) await add(`${ask}.${i}.${yes ? 'yes' : 'no'}`, f, ask, yes, i);
await add('outsider', outsider, 0, true, 0, fake);
writeFileSync('contracts/chat/tests/votes.txt', lines.join('\n') + '\n');
console.log(lines.length - 2, 'real votes written');
process.exit(0);

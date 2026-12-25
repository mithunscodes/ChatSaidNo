# Chat Said No

**Your friends vote in secret on what you buy. You'll never know who said no.**

**Play it now: https://chat-said-no.vercel.app**

[![checks](https://github.com/mithunscodes/ChatSaidNo/actions/workflows/checks.yml/badge.svg)](https://github.com/mithunscodes/ChatSaidNo/actions/workflows/checks.yml)

![Chat said no](docs/chat-said-no.jpg)

You put your money in a pot. To spend any of it, you have to ask the group chat. More than half of **all** your friends must say yes, and silence counts as no. If they say no, the payment is blocked and the money goes into your savings.

Think of it as a lobby with a secret ballot. Everyone can see who's in. Nobody can see who voted what, not even you. That's the point: friends only say "no, you have four pairs already" when it can't start a fight.

**Who it's for:** anyone who has ever sent "should I buy this" to a group chat and then bought it anyway.

## Try it in two minutes

Open https://chat-said-no.vercel.app, or run it yourself. You need [Node](https://nodejs.org) 22.18 or newer. No wallet, no keys, no environment variables.

```bash
npm install && npm start
```

Then open http://localhost:5180.

1. You land in a group chat. Jay wants sneakers. It's one yes, one no, and **you're the deciding vote**.
2. Tap **Nah**. About ten seconds later the payment is blocked, for real, on Stellar's test network.
3. Now be Jay. Tap **Who said no?** and try to work it out.
4. Open **What Stellar saw** and the receipt. Your vote is there. You aren't.
5. Tap **Start your own chat** to run the whole thing yourself, with real friends or pretend ones.

While Jay and the others argue, the page is opening a real chat on Stellar and casting two real secret votes. That takes 15 to 25 seconds, depending on how busy the test network is.

## It's really on Stellar

Contract (testnet): [`CCF6RPZIBQITISGM2XNXY3V2LRQER4EVR5ECVQYVFPGZOLVAAMX4HATH`](https://stellar.expert/explorer/testnet/contract/CCF6RPZIBQITISGM2XNXY3V2LRQER4EVR5ECVQYVFPGZOLVAAMX4HATH)

| What happened | Receipt |
| --- | --- |
| One secret no | [3e96dc55…](https://stellar.expert/explorer/testnet/tx/3e96dc5581a1c6cff95f1626e2ebbba9577328579465c945a8ae3bb057d57501) |
| The second no. Payment blocked, 2,400 saved | [c5262345…](https://stellar.expert/explorer/testnet/tx/c52623456e8bb6c7fa3d1c388a1324e329fe889306fe4d3a1b37edd4646d3ef2) |
| Two yeses posted together. Shop paid | [9b8f585c…](https://stellar.expert/explorer/testnet/tx/9b8f585ce6f9d044e8f2d9ba432e2b1e77ebda987df98c25678baa5f732f84fc) |

One secret vote costs about 0.03 XLM and uses 33 million of the 400 million instructions a transaction may use.

## Zero k**NO**wledge

Each vote comes with a proof that says: *someone in this chat voted, they haven't voted on this before, and this is their answer.* It doesn't say who. The contract checks that proof itself before any money moves.

| Piece | What it does | Take it out and |
| --- | --- | --- |
| BN254 proof checking, built into Stellar | The contract checks each secret vote itself | you'd have to trust our server to count |
| Poseidon hashing, built into Stellar | The contract works out the list of voters from the friends who joined | the owner could quietly leave a voter out |
| Votes nobody signs | A brand-new wallet, used once, posts each vote | your wallet would give you away |
| One contract holding the pot | The deciding vote and the payment are the same transaction | "chat said no" would only be advice |

Details that took some care:

- **No second vote, and no trail.** Each vote carries a one-time tag. The same friend always gets the same tag on one purchase, and an unrelated one on the next.
- **No tampering on the way.** The proof covers the answer and the reply, so whoever posts a vote can't flip it.
- **No giveaway writing style.** Secret replies come from a ready-made list, because your friends know how you type.
- **No late additions.** Once a chat starts, the list of friends is locked.
- **You know who's in, not who said no.** Everyone gives a name when they join, so a stranger stands out. Names are never linked to votes, and nobody can swap one on the way.
- **Strangers can't read it.** Names, the item and the excuse are locked with a key only the chat has. Every locked name is the same length. The price isn't hidden.

## Check it yourself

```bash
npm run check:testnet
```

This runs a whole chat on testnet in about two minutes, with friends joining and voting in the same second. It also tries to cheat: voting twice, flipping a vote, voting as an outsider, reusing an old vote, joining with a fake invite, swapping someone's name, and taking the money early. Each one must be refused.

With [Rust](https://rustup.rs) installed, this runs 18 contract tests against real proofs:

```bash
cargo test --release
```

The live contract was built from this source with Rust 1.101.0 and Stellar CLI 30.1.0, using `stellar contract build --optimize`. Its SHA-256 is `e43c669e3fca0619fef7ae2e4d3ac0e76fb0679f661917ff56fc4d50096247d1`.

## Where things are

| File | What it does |
| --- | --- |
| [`contracts/chat/src/lib.rs`](contracts/chat/src/lib.rs) | The pot, the friends, the purchases and the rules |
| [`contracts/chat/src/secret.rs`](contracts/chat/src/secret.rs) | Checks one secret vote |
| [`web/src/chain.ts`](web/src/chain.ts) | Everything that talks to Stellar |
| [`web/src/secret.ts`](web/src/secret.ts) | Makes votes, and locks names and purchases |
| [`web/src/demo.ts`](web/src/demo.ts) | The opening scene |
| [`web/src/new.ts`](web/src/new.ts), [`room.ts`](web/src/room.ts) | Your own chat |
| [`web/src/words.ts`](web/src/words.ts) | All the slang, in one place, because it will go out of date |

`npm run check` checks types and formatting. After a contract change, build and deploy it, then put the new address in `web/src/address.json`.

## What's real and what's pretend

**Real:** the contract, the pot, every vote and its proof, the blocked and paid transactions.

**Pretend:** Jay, Sam and Noor. The shop, which is just another test wallet. The money, which is free test XLM. The "pretend friends" you can add to your own chat, whose votes are random but go through the same proofs.

## What it can't do

- **If everyone votes the same way, there's no secret.** Three friends, three noes: you know. That's why a chat needs at least three friends, and four or more is better.
- **It can't stop you using your bank card.** It only guards what you put in the pot.
- **It can't check what you really bought.** You could say "groceries" and pay your own second wallet.
- **You could still invent a friend.** The owner could join under a made-up name and vote yes. Everyone sees the list of names and is told to look for strangers, but nothing proves a name is real.
- **It hides you from your friends, not from the network.** Your browser posts your vote directly, so the server that receives it can see your internet address. A version for real money needs a relay.
- **Friends get no alert.** You choose how long they have: ten minutes, an hour or a day. But they need the page open to see that you've asked, and silence is a no.
- **Your vote lives in your browser.** Clear it and you can't vote in that chat any more. Silence counts as no.
- **It hasn't been audited.** Testnet only. Don't put real money in it.

## Where this goes next

Shared money goes wrong because saying no has a price. Flatmates and a shared kitty. A club and its treasurer. A family helping someone get out of debt. A small team and its budget. They all need the same thing: a no that nobody has to answer for.

## Credits

Votes use [Semaphore](https://semaphore.pse.dev) v4, with the proving files from its public ceremony. The proof check in the contract is adapted from [semaphore-stellar](https://github.com/edenbd1/semaphore-stellar) by Eden Baudin. Both are MIT licensed; see [THIRD_PARTY.md](THIRD_PARTY.md). Everything else was written during Stellar Hacks: Full Orbit.

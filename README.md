# Chat Said No

**Your friends vote in secret on what you buy. You'll never know who said no.**

**Play it now: https://chat-said-no.vercel.app**

![Chat said no](docs/chat-said-no.jpg)

You put your money in a pot. To spend any of it, you have to ask the group chat. More than half of **all** your friends must say yes, and silence counts as no. If they say no, the payment is blocked and the money goes into your savings.

The votes are secret, even from you. That is the point: friends only say "no, you have four pairs already" when it can't start a fight.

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

While Jay and the others argue, the page is opening a real chat on Stellar and casting two real secret votes. That takes about 20 seconds.

## It's really on Stellar

Contract (testnet): [`CBNWLOIJMCGJVQXTVDQUAXAJWEKK5Y74SVONR7Z5A4FLWJIM3VMCYMQV`](https://stellar.expert/explorer/testnet/contract/CBNWLOIJMCGJVQXTVDQUAXAJWEKK5Y74SVONR7Z5A4FLWJIM3VMCYMQV)

| What happened | Receipt |
| --- | --- |
| One secret no | [c625e069…](https://stellar.expert/explorer/testnet/tx/c625e0694a430c44fcbe54d4a55fb33350f1c433cd7045876f76a60e7a246f89) |
| The second no. Payment blocked, 2,400 saved | [27b441a5…](https://stellar.expert/explorer/testnet/tx/27b441a58e5d6e95f1563b20965aaf6448b580008ca3e42a0dd1e98ee7e930de) |
| Two yeses posted together. Shop paid | [76c33a21…](https://stellar.expert/explorer/testnet/tx/76c33a215bbfd2daef23889adcf83231bf342f7fa8b888c5834acd69cc55ac83) |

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
- **What you're buying is private too.** The item and the excuse are locked with a key only the chat has. The price isn't hidden.

## Check it yourself

```bash
npm run check:testnet
```

This runs a whole chat on testnet in about a minute and a half. It also tries to cheat: voting twice, flipping a vote, voting as an outsider, reusing an old vote, joining with a fake invite, and taking the money early. Each one must be refused.

With [Rust](https://rustup.rs) installed, this runs 17 contract tests against real proofs:

```bash
cargo test --release
```

The contract is in [`contracts/chat/src/lib.rs`](contracts/chat/src/lib.rs) and the proof check is in [`secret.rs`](contracts/chat/src/secret.rs). The live contract was built from this source with Rust 1.101.0 and Stellar CLI 30.1.0, using `stellar contract build --optimize`. Its SHA-256 is `6425352b8f66fc9f5a0fbe09b61a0ee82dbf56aa727c762db9d667884065b8b0`.

## What's real and what's pretend

**Real:** the contract, the pot, every vote and its proof, the blocked and paid transactions.

**Pretend:** Jay, Sam and Noor. The shop, which is just another test wallet. The money, which is free test XLM. The "pretend friends" you can add to your own chat, whose votes are random but go through the same proofs.

## What it can't do

- **If everyone votes the same way, there's no secret.** Three friends, three noes: you know. That's why a chat needs at least three friends, and four or more is better.
- **It can't stop you using your bank card.** It only guards what you put in the pot.
- **It can't check what you really bought.** You could say "groceries" and pay your own second wallet.
- **You could invite yourself.** The owner could join as a fake friend and vote yes. Friends see how many are in the chat, so the page tells them to count heads.
- **It hides you from your friends, not from the network.** Your browser posts your vote directly, so the server that receives it can see your internet address. A version for real money needs a relay.
- **Friends get ten minutes, and no alert.** They need the page open to see that you've asked. After ten minutes, silence is a no.
- **Your vote lives in your browser.** Clear it and you can't vote in that chat any more. Silence counts as no.
- **It hasn't been audited.** Testnet only. Don't put real money in it.

## Where this goes next

Shared money goes wrong because saying no has a price. Flatmates and a shared kitty. A club and its treasurer. A family helping someone get out of debt. A small team and its budget. They all need the same thing: a no that nobody has to answer for.

## Credits

Votes use [Semaphore](https://semaphore.pse.dev) v4, with the proving files from its public ceremony. The proof check in the contract is adapted from [semaphore-stellar](https://github.com/edenbd1/semaphore-stellar) by Eden Baudin. Both are MIT licensed; see [THIRD_PARTY.md](THIRD_PARTY.md). Everything else was written during Stellar Hacks: Full Orbit.

# Chat Said No

Your friends vote in secret on what you buy. You'll never know who said no.

Play it: https://chat-said-no.vercel.app (nothing to install, no wallet needed)

![Jay wanted sneakers. The chat said no, and now Jay wants to know who it was.](docs/chat-said-no.jpg)

You know when you send "should I buy this" to the group chat, everyone says no, and you buy it anyway? Here the money is in a pot, and it can't leave until more than half of your friends say yes. If somebody doesn't vote, that counts as a no. Whatever they turn down goes into your savings instead.

You can see who's in the chat, but you can't see who voted what, and neither can anyone else. Otherwise it wouldn't work. People don't like telling a friend "you already have four pairs" when that friend can be annoyed at them about it.

## Who it's for

People who can't trust themselves with their own money, but do trust their friends. It's for the big wants, the sneakers and the concert tickets, not for every coffee.

Locking your own money away sounds like something nobody would sign up for, but they do. When a bank in the Philippines offered 710 customers an account they couldn't freely take money out of, [28% of them opened one](https://isps.yale.edu/research/publications/isps06-009). This is that, except the lock is your group chat. The secret voting is our bet on top, and nobody has tested that part yet.

## Trying it

The link above starts with three short pages about who Jay is and what you're doing there. Then you're in a chat where Jay wants something, it's one yes and one no, and you're the last to vote. There are five different chats, and you get a new one each time. One of them is about a lamp shaped like a goose. At the end you can try two that aren't jokes: a team where one person looks after everybody's money and wants to spend it, and a friend who's paying off a debt. Tap NAH, pick a roast, and about ten seconds later the payment gets blocked on Stellar's test network. Jay will then ask who did it. You can lie.

At the end it shows you what Stellar saw of your vote, which is a lot, but not that it was you.

After that you can start your own chat, with real friends or pretend ones. "How it works" at the top has the short version of this page.

## How to run it

You need [Node](https://nodejs.org) 22.18 or newer:

```bash
npm install && npm start
```

and then open http://localhost:5180.

There's nothing to configure and there are no keys to add. The page talks straight to Stellar's test network, using the contract that's already there.

While you read the opening pages, the app is opening a real chat on Stellar and casting two real secret votes in it, which takes 15 to 25 seconds. If you skip ahead, Jay and Sam argue until it's done. The paper people are a film: we built the set in three.js and shot it one pose at a time, and the app only plays the videos.

## On Stellar

The contract is on testnet at [`CCF6RPZIBQITISGM2XNXY3V2LRQER4EVR5ECVQYVFPGZOLVAAMX4HATH`](https://stellar.expert/explorer/testnet/contract/CCF6RPZIBQITISGM2XNXY3V2LRQER4EVR5ECVQYVFPGZOLVAAMX4HATH). Some transactions to look at:

- [a secret no](https://stellar.expert/explorer/testnet/tx/3e96dc5581a1c6cff95f1626e2ebbba9577328579465c945a8ae3bb057d57501)
- [the second no, which blocked the payment and moved 2,400 into savings](https://stellar.expert/explorer/testnet/tx/c52623456e8bb6c7fa3d1c388a1324e329fe889306fe4d3a1b37edd4646d3ef2)
- [two yeses posted together, which paid the shop](https://stellar.expert/explorer/testnet/tx/9b8f585ce6f9d044e8f2d9ba432e2b1e77ebda987df98c25678baa5f732f84fc)

There's no admin and no way to update the contract. Whoever uploaded it can't change the rules, read a vote or take a pot.

A vote uses 33 million of the 400 million instructions a transaction is allowed. The same vote cost 0.033 XLM on 25 December and 0.076 XLM on 1 January. Nearly all of that is rent for storing it, and Stellar's price for storage moves with how much the whole network is holding.

## How the secret part works

Every vote comes with a zero-knowledge proof. It says that someone in this chat voted, that they haven't voted on this purchase before, and what their answer was. It doesn't say which friend it was. The contract checks the proof itself, with the BN254 support that's built into Stellar, so there's no server of ours that you'd have to trust to count votes.

The contract also builds the list of voters itself, from the friends who joined, using Stellar's built-in Poseidon hashing. If the owner could hand in that list, they could quietly leave out the friend who always says no. Once the chat starts the list is locked.

Votes are posted by a brand-new wallet that gets used once, because a vote sent from your own wallet would have your name on it. The proof covers the answer, so whoever posts it can't change it. It also carries a tag that's always the same for one friend on one purchase, which is how a second vote gets refused. On the next purchase the tag is different, so nobody can follow you from one vote to another.

The comments on votes come from a fixed list. Your friends know how you type.

The last vote and the payment happen in the same transaction. There's no moment where the chat has said no and the money can still go out.

Names, items and excuses are encrypted with a key that only people with the invite have. Prices aren't hidden.

## Testing it

```bash
npm run check:testnet
```

runs a whole chat on testnet in about two minutes, with friends joining and voting at the same second. It also tries to cheat (voting twice, flipping a vote, voting from outside, replaying an old vote, faking an invite, swapping a name, taking the money out early) and fails if any of that works.

```bash
cargo test --release
```

runs the 18 contract tests, using real proofs. You need [Rust](https://rustup.rs) for that one.

The live contract was built from this source with Rust 1.101.0 and Stellar CLI 30.1.0, using `stellar contract build --optimize`. Its SHA-256 is `e43c669e3fca0619fef7ae2e4d3ac0e76fb0679f661917ff56fc4d50096247d1`.

If you change the contract, or testnet has been wiped, upload it again and put the new address in `web/src/address.json`:

```bash
stellar keys generate me --network testnet --fund
stellar contract build --optimize
stellar contract deploy --wasm target/wasm32v1-none/release/chat_said_no.wasm --source me --network testnet
```

`npm run check` does types and formatting.

## Finding your way around

The rules are in [`contracts/chat/src/lib.rs`](contracts/chat/src/lib.rs), and [`secret.rs`](contracts/chat/src/secret.rs) next to it checks a single vote. On the web side, [`chain.ts`](web/src/chain.ts) talks to Stellar, [`secret.ts`](web/src/secret.ts) makes the votes, [`demo.ts`](web/src/demo.ts) is the opening scene, [`stories.ts`](web/src/stories.ts) is what they argue about, [`scene.ts`](web/src/scene.ts) plays the film pages and [`room.ts`](web/src/room.ts) is your own chat. The marker pen is [`pen.ts`](web/src/pen.ts), and the faces and wallpaper it drew are in [`doodles.ts`](web/src/doodles.ts). The rest of the slang is in [`words.ts`](web/src/words.ts), because it won't age well.

## Things to know before you trust it

It's on testnet and nobody has audited it. The money is free test XLM, the shop is just another wallet, and Jay, Sam and Noor are made up. If you add pretend friends to your own chat they vote at random, though their proofs are real.

It's free to use because it's testnet. Every visitor and every vote gets a throwaway wallet, filled with free test money. With real money somebody would have to pay for those wallets and the fees, and we haven't built that part.

Testnet gets wiped a few times a year. Stellar [says](https://developers.stellar.org/docs/networks) nothing more is scheduled for 2026 and hasn't announced dates for 2027. A wipe would delete every chat and the contract with it, so the live site would stop working until the contract is uploaded again.

If everyone votes the same way there's no secret left. With three friends and three noes, you know. You need at least three friends to start, and five is better.

What if one of your friends just wants you to fail? They get one vote like everyone else. They can't touch the money, can't vote twice, and can't say yes to anything you didn't ask for. In a group of five you'd still only need three of the other four. But you won't find out who it is, and you can't remove them once the chat has started.

You can invent a friend, join as them and vote yes. Everyone sees the list of names and gets told to look out for strangers, but nothing proves that a name is a real person.

It only guards what you put in the pot. It can't stop you using your bank card, and it can't tell whether "groceries" was really groceries.

Your vote is hidden from your friends, but the server that receives it can see your internet address. For real money it would need a relay in between.

Keys stay in your browser. Every chat makes its own throwaway test wallets and voting secrets, and they're saved in your browser's storage without a password. They're never sent to us, because there's no server of ours to send them to. The invite link contains a key too: whoever has the link can read the chat and join it until it starts. That's fine for test money, but real money would need a proper wallet.

Nobody gets a notification. You can give friends ten minutes, an hour or a day to vote, but they have to have the page open to notice. And your place in a chat is saved in your browser, so if you clear it you can't vote there any more.

## What else it could be for

Flatmates with a kitty, a sports team and whoever looks after its money, a family helping someone out of debt, a small team with a budget. In all of those somebody ends up spending the money because nobody wanted to be the one to say no.

One catch: whatever's left goes back to whoever opened the pot. For a team or a flat that has to be someone you trust to hand it over. Splitting it back between everyone isn't built.

## Credits

Votes use [Semaphore](https://semaphore.pse.dev) v4 and the proving files from its public ceremony. The proof check in the contract is adapted from [semaphore-stellar](https://github.com/edenbd1/semaphore-stellar) by Eden Baudin. Both are MIT licensed, see [THIRD_PARTY.md](THIRD_PARTY.md). The rest was made for Stellar Hacks: Full Orbit.

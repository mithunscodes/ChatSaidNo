#![no_std]
#![allow(clippy::too_many_arguments)] // the SDK's generated client adds one to every function
//! Chat Said No. Your friends vote in secret on what you buy, and the money obeys.
//!
//! You put money in a pot. To spend any of it you have to ask, and more than half of ALL your friends
//! must say yes. Silence counts as no. A blocked purchase goes into your savings, and nobody, including
//! you, can find out who blocked it. Whatever is left comes back to you on the date you picked.
//!
//! A chat is named by its invite key and a purchase by its place in the chat, so two chats never touch
//! the same storage and any number of them can run at the same moment.
//!
//! Everyone in a chat gives a name, locked with a key only the chat has. So friends can see who is in,
//! and spot a stranger, but a name is never linked to a vote.
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, xdr::ToXdr, Address, Bytes, BytesN, Env, Vec,
};

pub mod secret;
mod vk;
use secret::Proof;

/// Fewer than three friends is not a secret: you could work out who said no.
pub const MIN_FRIENDS: u32 = 3;
pub const MAX_FRIENDS: u32 = 16;
pub const MAX_WORDS: u32 = 512;
pub const MAX_NAME: u32 = 160;
const DAY_LEDGERS: u32 = 17_280;

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Error {
    /// There is no chat with that key.
    NoChat = 1,
    /// There is no purchase with that number.
    NoAsk = 2,
    /// The chat has already started, so the friends are fixed.
    Started = 3,
    /// The chat has not started yet.
    NotStarted = 4,
    /// A chat needs 3 to 16 friends.
    BadFriends = 5,
    /// That friend is already in.
    AlreadyIn = 6,
    /// There is not enough money in the pot.
    PotTooSmall = 7,
    /// That amount or time does not make sense.
    BadNumber = 8,
    /// The vote is over.
    Over = 9,
    /// The vote is still going.
    StillVoting = 10,
    /// This friend already voted.
    AlreadyVoted = 11,
    /// That vote does not come from one of the friends.
    NotAFriend = 12,
    /// The money is locked until the date you picked.
    Locked = 13,
    /// That key already has a chat.
    Taken = 14,
    /// Everyone in a chat needs a name, and it can't be that long.
    BadName = 15,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Chat {
    pub owner: Address,
    pub token: Address,
    /// Money that can be asked for.
    pub pot: i128,
    /// Money your friends saved you from spending.
    pub saved: i128,
    /// When whatever is left comes back.
    pub until: u64,
    /// One public code per friend. It says who is in the chat, never how they voted.
    pub friends: Vec<BytesN<32>>,
    /// Fingerprint of `friends`, set when the chat starts.
    pub group: Option<BytesN<32>>,
    /// How many purchases have been asked about. They are numbered from 0.
    pub asks: u32,
}

#[contracttype]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum State {
    Voting = 0,
    Bought = 1,
    Blocked = 2,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Ask {
    pub price: i128,
    pub to: Address,
    /// What it is and your excuse, locked with a key only the chat has.
    pub words: Bytes,
    pub closes: u64,
    pub yes: u32,
    pub no: u32,
    /// Which ready-made reply came with each vote, in the order they arrived.
    pub replies: Vec<u32>,
    pub state: State,
}

/// Something someone wants to buy.
#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Want {
    pub price: i128,
    pub to: Address,
    pub words: Bytes,
    pub seconds: u64,
}

/// One secret vote. The proof covers `yes` and `reply`, so neither can be changed on the way.
#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Ballot {
    pub yes: bool,
    pub reply: u32,
    pub tag: BytesN<32>,
    pub proof: Proof,
}

#[contracttype]
enum Key {
    Chat(BytesN<32>),
    Names(BytesN<32>),
    Ask(BytesN<32>, u32),
    Voted(BytesN<32>, u32, BytesN<32>),
}

#[contractevent]
pub struct Asked {
    #[topic]
    pub chat: BytesN<32>,
    pub ask: u32,
    pub price: i128,
}
#[contractevent]
pub struct SomeoneVoted {
    #[topic]
    pub chat: BytesN<32>,
    pub ask: u32,
    pub yes: u32,
    pub no: u32,
}
#[contractevent]
pub struct Decided {
    #[topic]
    pub chat: BytesN<32>,
    pub ask: u32,
    pub bought: bool,
    pub price: i128,
}

#[contract]
pub struct ChatSaidNo;

#[contractimpl]
impl ChatSaidNo {
    /// Start a chat. `chat` is a fresh public key: friends join with the private half, sent to them as an
    /// invite. `name` is the owner's, locked. `until` is when leftover money comes back.
    pub fn open(env: Env, owner: Address, token: Address, chat: BytesN<32>, name: Bytes, until: u64) -> Result<(), Error> {
        owner.require_auth();
        if until <= env.ledger().timestamp() {
            return Err(Error::BadNumber);
        }
        if env.storage().persistent().has(&Key::Chat(chat.clone())) {
            return Err(Error::Taken);
        }
        check_name(&name)?;
        save(&env, &Key::Names(chat.clone()), &Vec::from_array(&env, [name]));
        save(&env, &Key::Chat(chat), &Chat { owner, token, pot: 0, saved: 0, until, friends: Vec::new(&env), group: None, asks: 0 });
        Ok(())
    }

    /// Start straight away with friends you already have, such as last month's chat, money in the pot,
    /// and the first thing you want. `names` starts with yours, then one per friend in the same order.
    pub fn open_again(
        env: Env,
        owner: Address,
        token: Address,
        chat: BytesN<32>,
        names: Vec<Bytes>,
        until: u64,
        friends: Vec<BytesN<32>>,
        amount: i128,
        first: Want,
    ) -> Result<(), Error> {
        if !(MIN_FRIENDS..=MAX_FRIENDS).contains(&friends.len()) {
            return Err(Error::BadFriends);
        }
        for (i, f) in friends.iter().enumerate() {
            if !secret::in_field(&f) {
                return Err(Error::BadFriends);
            }
            if friends.first_index_of(&f) != Some(i as u32) {
                return Err(Error::AlreadyIn);
            }
        }
        if amount <= 0 {
            return Err(Error::BadNumber);
        }
        if names.len() != friends.len() + 1 {
            return Err(Error::BadName);
        }
        for name in names.iter() {
            check_name(&name)?;
        }
        Self::open(env.clone(), owner.clone(), token.clone(), chat.clone(), names.get_unchecked(0), until)?;
        save(&env, &Key::Names(chat.clone()), &names);
        let mut c = get_chat(&env, &chat)?;
        c.group = Some(secret::fingerprint(&env, &friends));
        c.friends = friends;
        c.pot = amount;
        token::TokenClient::new(&env, &token).transfer(&owner, env.current_contract_address(), &amount);
        put_to_chat(&env, chat, c, first)?;
        Ok(())
    }

    /// Join with an invite. The signature covers this chat, this friend and their locked name, so it cannot
    /// be reused and the name cannot be swapped. Nobody's wallet is involved, so a stranger can post it.
    pub fn join(env: Env, chat: BytesN<32>, friend: BytesN<32>, name: Bytes, invited: BytesN<64>) -> Result<u32, Error> {
        let mut c = get_chat(&env, &chat)?;
        if c.group.is_some() {
            return Err(Error::Started);
        }
        if c.friends.len() >= MAX_FRIENDS || !secret::in_field(&friend) {
            return Err(Error::BadFriends);
        }
        if c.friends.contains(&friend) {
            return Err(Error::AlreadyIn);
        }
        check_name(&name)?;
        let mut m = Bytes::from_slice(&env, b"chat-said-no:join");
        m.append(&env.current_contract_address().to_xdr(&env));
        m.extend_from_array(&chat.to_array());
        m.extend_from_array(&friend.to_array());
        m.append(&name);
        env.crypto().ed25519_verify(&chat, &m, &invited);
        let mut names = Self::names(env.clone(), chat.clone())?;
        names.push_back(name);
        save(&env, &Key::Names(chat.clone()), &names);
        c.friends.push_back(friend);
        save(&env, &Key::Chat(chat), &c);
        Ok(c.friends.len())
    }

    /// Lock the list of friends. After this nobody can be added, so you cannot bring in your own yes.
    pub fn start(env: Env, chat: BytesN<32>) -> Result<(), Error> {
        let mut c = get_chat(&env, &chat)?;
        c.owner.require_auth();
        if c.group.is_some() {
            return Err(Error::Started);
        }
        if c.friends.len() < MIN_FRIENDS {
            return Err(Error::BadFriends);
        }
        c.group = Some(secret::fingerprint(&env, &c.friends));
        save(&env, &Key::Chat(chat), &c);
        Ok(())
    }

    /// Put money in the pot. Anyone can.
    pub fn top_up(env: Env, chat: BytesN<32>, from: Address, amount: i128) -> Result<i128, Error> {
        from.require_auth();
        if amount <= 0 {
            return Err(Error::BadNumber);
        }
        let mut c = get_chat(&env, &chat)?;
        c.pot += amount;
        save(&env, &Key::Chat(chat), &c);
        token::TokenClient::new(&env, &c.token).transfer(&from, env.current_contract_address(), &amount);
        Ok(c.pot)
    }

    /// "Chat, should I buy this?" The price leaves the pot now and waits for the answer.
    pub fn ask(env: Env, chat: BytesN<32>, want: Want) -> Result<u32, Error> {
        let c = get_chat(&env, &chat)?;
        c.owner.require_auth();
        put_to_chat(&env, chat, c, want)
    }

    /// Cast a secret vote. Nobody signs this, on purpose: whoever posts it learns nothing except that
    /// some friend voted. The moment the answer is certain, the money moves.
    pub fn vote(env: Env, chat: BytesN<32>, ask: u32, ballot: Ballot) -> Result<Ask, Error> {
        let one = Vec::from_array(&env, [ballot]);
        Self::vote_together(env, chat, ask, one)
    }

    /// Post several friends' votes at once, so not even the time gives away who voted when.
    /// All of them must be good. Any that arrive after the answer is certain are not needed.
    pub fn vote_together(env: Env, chat: BytesN<32>, ask: u32, ballots: Vec<Ballot>) -> Result<Ask, Error> {
        let mut a = get_ask(&env, &chat, ask)?;
        if a.state != State::Voting || env.ledger().timestamp() > a.closes {
            return Err(Error::Over);
        }
        let mut c = get_chat(&env, &chat)?;
        let group = c.group.clone().ok_or(Error::NotStarted)?;
        let (scope, needed) = (Self::scope(env.clone(), chat.clone(), ask), c.friends.len() / 2 + 1);
        for b in ballots.iter() {
            if a.state != State::Voting {
                break;
            }
            if b.reply > 1_000 {
                return Err(Error::BadNumber);
            }
            let voted = Key::Voted(chat.clone(), ask, b.tag.clone());
            if env.storage().persistent().has(&voted) {
                return Err(Error::AlreadyVoted);
            }
            if !secret::holds(&env, &group, &b.tag, b.reply * 2 + b.yes as u32, &scope, &b.proof) {
                return Err(Error::NotAFriend);
            }
            save(&env, &voted, &true);
            if b.yes {
                a.yes += 1
            } else {
                a.no += 1
            }
            a.replies.push_back(b.reply);
            if a.yes >= needed {
                decide(&env, &chat, ask, &mut a, &mut c, true)
            } else if c.friends.len() - a.no < needed {
                decide(&env, &chat, ask, &mut a, &mut c, false)
            }
        }
        save(&env, &Key::Ask(chat.clone(), ask), &a);
        SomeoneVoted { chat, ask, yes: a.yes, no: a.no }.publish(&env);
        Ok(a)
    }

    /// Time is up and there were not enough yeses, so it is a no. Anyone can call this.
    pub fn time_up(env: Env, chat: BytesN<32>, ask: u32) -> Result<Ask, Error> {
        let mut a = get_ask(&env, &chat, ask)?;
        if a.state != State::Voting {
            return Err(Error::Over);
        }
        if env.ledger().timestamp() <= a.closes {
            return Err(Error::StillVoting);
        }
        let mut c = get_chat(&env, &chat)?;
        decide(&env, &chat, ask, &mut a, &mut c, false);
        save(&env, &Key::Ask(chat, ask), &a);
        Ok(a)
    }

    /// Take home the savings and whatever is left in the pot, once the date has come.
    pub fn take_home(env: Env, chat: BytesN<32>) -> Result<i128, Error> {
        let mut c = get_chat(&env, &chat)?;
        c.owner.require_auth();
        if env.ledger().timestamp() < c.until {
            return Err(Error::Locked);
        }
        let all = c.pot + c.saved;
        if all == 0 {
            return Err(Error::PotTooSmall);
        }
        c.pot = 0;
        c.saved = 0;
        save(&env, &Key::Chat(chat), &c);
        token::TokenClient::new(&env, &c.token).transfer(&env.current_contract_address(), &c.owner, &all);
        Ok(all)
    }

    pub fn chat(env: Env, chat: BytesN<32>) -> Result<Chat, Error> {
        get_chat(&env, &chat)
    }
    /// Everyone's locked names: the owner first, then the friends in the order they joined.
    pub fn names(env: Env, chat: BytesN<32>) -> Result<Vec<Bytes>, Error> {
        env.storage().persistent().get(&Key::Names(chat)).ok_or(Error::NoChat)
    }
    pub fn asked(env: Env, chat: BytesN<32>, ask: u32) -> Result<Ask, Error> {
        get_ask(&env, &chat, ask)
    }

    /// The number every vote on this purchase is tied to, so a vote cannot be replayed on another one.
    pub fn scope(env: Env, chat: BytesN<32>, ask: u32) -> BytesN<32> {
        let mut m = env.current_contract_address().to_xdr(&env);
        m.extend_from_array(&chat.to_array());
        m.extend_from_array(&ask.to_be_bytes());
        secret::shorten(&env, env.crypto().sha256(&m).to_array())
    }
}

fn check_name(name: &Bytes) -> Result<(), Error> {
    if name.is_empty() || name.len() > MAX_NAME {
        Err(Error::BadName)
    } else {
        Ok(())
    }
}

fn put_to_chat(env: &Env, chat: BytesN<32>, mut c: Chat, w: Want) -> Result<u32, Error> {
    if c.group.is_none() {
        return Err(Error::NotStarted);
    }
    if w.price <= 0 || !(10..=86_400).contains(&w.seconds) || w.words.len() > MAX_WORDS {
        return Err(Error::BadNumber);
    }
    if w.price > c.pot {
        return Err(Error::PotTooSmall);
    }
    let id = c.asks;
    c.asks += 1;
    c.pot -= w.price;
    save(env, &Key::Chat(chat.clone()), &c);
    let closes = env.ledger().timestamp() + w.seconds;
    save(
        env,
        &Key::Ask(chat.clone(), id),
        &Ask { price: w.price, to: w.to, words: w.words, closes, yes: 0, no: 0, replies: Vec::new(env), state: State::Voting },
    );
    Asked { chat, ask: id, price: w.price }.publish(env);
    Ok(id)
}

fn decide(env: &Env, chat: &BytesN<32>, ask: u32, a: &mut Ask, c: &mut Chat, bought: bool) {
    a.state = if bought { State::Bought } else { State::Blocked };
    if bought {
        token::TokenClient::new(env, &c.token).transfer(&env.current_contract_address(), &a.to, &a.price);
    } else {
        c.saved += a.price;
        save(env, &Key::Chat(chat.clone()), c);
    }
    Decided { chat: chat.clone(), ask, bought, price: a.price }.publish(env);
}

fn save<T: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key, v: &T) {
    env.storage().persistent().set(key, v);
    env.storage().persistent().extend_ttl(key, 60 * DAY_LEDGERS, 120 * DAY_LEDGERS);
    env.storage().instance().extend_ttl(60 * DAY_LEDGERS, 120 * DAY_LEDGERS);
}
fn get_chat(env: &Env, chat: &BytesN<32>) -> Result<Chat, Error> {
    env.storage().persistent().get(&Key::Chat(chat.clone())).ok_or(Error::NoChat)
}
fn get_ask(env: &Env, chat: &BytesN<32>, ask: u32) -> Result<Ask, Error> {
    env.storage().persistent().get(&Key::Ask(chat.clone(), ask)).ok_or(Error::NoAsk)
}

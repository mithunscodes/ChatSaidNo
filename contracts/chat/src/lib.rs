#![no_std]
//! Chat Said No. Your friends vote in secret on what you buy, and the money obeys.
//!
//! You put money in a pot. To spend any of it you have to ask, and more than half of ALL your friends
//! must say yes. Silence counts as no. A blocked purchase goes into your savings, and nobody, including
//! you, can find out who blocked it. Whatever is left comes back to you on the date you picked.
use soroban_sdk::{contract, contracterror, contractevent, contractimpl, contracttype, token, xdr::ToXdr, Address, Bytes, BytesN, Env, Vec};

pub mod secret;
mod vk;
use secret::Proof;

/// Fewer than three friends is not a secret: you could work out who said no.
pub const MIN_FRIENDS: u32 = 3;
pub const MAX_FRIENDS: u32 = 16;
pub const MAX_WORDS: u32 = 512;
const DAY_LEDGERS: u32 = 17_280;

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Error {
    /// There is no chat with that number.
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
    /// Holding the matching key is what lets someone join.
    pub invite: BytesN<32>,
    /// One public code per friend. It says who is in the chat, never how they voted.
    pub friends: Vec<BytesN<32>>,
    /// Fingerprint of `friends`, set when the chat starts.
    pub group: Option<BytesN<32>>,
}

#[contracttype]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum State { Voting = 0, Bought = 1, Blocked = 2 }

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Ask {
    pub chat: u32,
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

#[contracttype]
enum Key { Chats, Asks, Chat(u32), Ask(u32), Voted(u32, BytesN<32>) }

#[contractevent]
pub struct Asked { #[topic] pub chat: u32, pub ask: u32, pub price: i128 }
#[contractevent]
pub struct SomeoneVoted { #[topic] pub ask: u32, pub yes: u32, pub no: u32 }
#[contractevent]
pub struct Decided { #[topic] pub chat: u32, pub ask: u32, pub bought: bool, pub price: i128 }

#[contract]
pub struct ChatSaidNo;

#[contractimpl]
impl ChatSaidNo {
    /// Start a chat. Send the invite key to friends; `until` is when leftover money comes back.
    pub fn open(env: Env, owner: Address, token: Address, invite: BytesN<32>, until: u64) -> Result<u32, Error> {
        owner.require_auth();
        if until <= env.ledger().timestamp() { return Err(Error::BadNumber); }
        let id = next(&env, Key::Chats);
        save(&env, &Key::Chat(id), &Chat { owner, token, pot: 0, saved: 0, until, invite, friends: Vec::new(&env), group: None });
        Ok(id)
    }

    /// Join with an invite. The signature covers this chat and this friend, so it cannot be reused.
    /// Nobody's wallet is involved, so a stranger can post it for them.
    pub fn join(env: Env, chat: u32, friend: BytesN<32>, invited: BytesN<64>) -> Result<u32, Error> {
        let mut c = get_chat(&env, chat)?;
        if c.group.is_some() { return Err(Error::Started); }
        if c.friends.len() >= MAX_FRIENDS || !secret::in_field(&friend) { return Err(Error::BadFriends); }
        if c.friends.contains(&friend) { return Err(Error::AlreadyIn); }
        let mut m = Bytes::from_slice(&env, b"chat-said-no:join");
        m.append(&env.current_contract_address().to_xdr(&env));
        m.extend_from_array(&chat.to_be_bytes());
        m.extend_from_array(&friend.to_array());
        env.crypto().ed25519_verify(&c.invite, &m, &invited);
        c.friends.push_back(friend);
        save(&env, &Key::Chat(chat), &c);
        Ok(c.friends.len())
    }

    /// Lock the list of friends. After this nobody can be added, so you cannot bring in your own yes.
    pub fn start(env: Env, chat: u32) -> Result<(), Error> {
        let mut c = get_chat(&env, chat)?;
        c.owner.require_auth();
        if c.group.is_some() { return Err(Error::Started); }
        if c.friends.len() < MIN_FRIENDS { return Err(Error::BadFriends); }
        c.group = Some(secret::fingerprint(&env, &c.friends));
        save(&env, &Key::Chat(chat), &c);
        Ok(())
    }

    /// Put money in the pot. Anyone can.
    pub fn top_up(env: Env, chat: u32, from: Address, amount: i128) -> Result<i128, Error> {
        from.require_auth();
        if amount <= 0 { return Err(Error::BadNumber); }
        let mut c = get_chat(&env, chat)?;
        c.pot += amount;
        save(&env, &Key::Chat(chat), &c);
        token::TokenClient::new(&env, &c.token).transfer(&from, env.current_contract_address(), &amount);
        Ok(c.pot)
    }

    /// "Chat, should I buy this?" The price leaves the pot now and waits for the answer.
    pub fn ask(env: Env, chat: u32, price: i128, to: Address, words: Bytes, seconds: u64) -> Result<u32, Error> {
        let mut c = get_chat(&env, chat)?;
        c.owner.require_auth();
        if c.group.is_none() { return Err(Error::NotStarted); }
        if price <= 0 || !(10..=86_400).contains(&seconds) || words.len() > MAX_WORDS { return Err(Error::BadNumber); }
        if price > c.pot { return Err(Error::PotTooSmall); }
        c.pot -= price;
        save(&env, &Key::Chat(chat), &c);
        let id = next(&env, Key::Asks);
        let closes = env.ledger().timestamp() + seconds;
        save(&env, &Key::Ask(id), &Ask { chat, price, to, words, closes, yes: 0, no: 0, replies: Vec::new(&env), state: State::Voting });
        Asked { chat, ask: id, price }.publish(&env);
        Ok(id)
    }

    /// Cast a secret vote. Nobody signs this, on purpose: whoever posts it learns nothing except that
    /// some friend voted. The vote and its reply are part of the proof, so they cannot be changed.
    /// The moment the answer is certain, the money moves.
    pub fn vote(env: Env, ask: u32, yes: bool, reply: u32, tag: BytesN<32>, proof: Proof) -> Result<Ask, Error> {
        let mut a = get_ask(&env, ask)?;
        if a.state != State::Voting || env.ledger().timestamp() > a.closes { return Err(Error::Over); }
        if reply > 1_000 { return Err(Error::BadNumber); }
        let c = get_chat(&env, a.chat)?;
        let voted = Key::Voted(ask, tag.clone());
        if env.storage().persistent().has(&voted) { return Err(Error::AlreadyVoted); }
        let group = c.group.clone().ok_or(Error::NotStarted)?;
        if !secret::holds(&env, &group, &tag, reply * 2 + yes as u32, &Self::scope(env.clone(), ask), &proof) { return Err(Error::NotAFriend); }
        save(&env, &voted, &true);
        if yes { a.yes += 1 } else { a.no += 1 }
        a.replies.push_back(reply);
        SomeoneVoted { ask, yes: a.yes, no: a.no }.publish(&env);
        let needed = c.friends.len() / 2 + 1;
        if a.yes >= needed { decide(&env, ask, &mut a, c, true) } else if c.friends.len() - a.no < needed { decide(&env, ask, &mut a, c, false) }
        save(&env, &Key::Ask(ask), &a);
        Ok(a)
    }

    /// Time is up and there were not enough yeses, so it is a no. Anyone can call this.
    pub fn time_up(env: Env, ask: u32) -> Result<Ask, Error> {
        let mut a = get_ask(&env, ask)?;
        if a.state != State::Voting { return Err(Error::Over); }
        if env.ledger().timestamp() <= a.closes { return Err(Error::StillVoting); }
        let c = get_chat(&env, a.chat)?;
        decide(&env, ask, &mut a, c, false);
        save(&env, &Key::Ask(ask), &a);
        Ok(a)
    }

    /// Take home the savings and whatever is left in the pot, once the date has come.
    pub fn take_home(env: Env, chat: u32) -> Result<i128, Error> {
        let mut c = get_chat(&env, chat)?;
        c.owner.require_auth();
        if env.ledger().timestamp() < c.until { return Err(Error::Locked); }
        let all = c.pot + c.saved;
        if all == 0 { return Err(Error::PotTooSmall); }
        c.pot = 0;
        c.saved = 0;
        save(&env, &Key::Chat(chat), &c);
        token::TokenClient::new(&env, &c.token).transfer(&env.current_contract_address(), &c.owner, &all);
        Ok(all)
    }

    pub fn chat(env: Env, id: u32) -> Result<Chat, Error> { get_chat(&env, id) }
    pub fn asked(env: Env, id: u32) -> Result<Ask, Error> { get_ask(&env, id) }

    /// The number every vote on this purchase is tied to, so a vote cannot be replayed on another one.
    pub fn scope(env: Env, ask: u32) -> BytesN<32> {
        let mut m = env.current_contract_address().to_xdr(&env);
        m.extend_from_array(&ask.to_be_bytes());
        secret::shorten(&env, env.crypto().sha256(&m).to_array())
    }
}

fn decide(env: &Env, id: u32, a: &mut Ask, mut c: Chat, bought: bool) {
    a.state = if bought { State::Bought } else { State::Blocked };
    if bought {
        token::TokenClient::new(env, &c.token).transfer(&env.current_contract_address(), &a.to, &a.price);
    } else {
        c.saved += a.price;
        save(env, &Key::Chat(a.chat), &c);
    }
    Decided { chat: a.chat, ask: id, bought, price: a.price }.publish(env);
}

fn next(env: &Env, counter: Key) -> u32 {
    let id: u32 = env.storage().instance().get(&counter).unwrap_or(0);
    env.storage().instance().set(&counter, &(id + 1));
    env.storage().instance().extend_ttl(60 * DAY_LEDGERS, 120 * DAY_LEDGERS);
    id
}
fn save<T: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key, v: &T) {
    env.storage().persistent().set(key, v);
    env.storage().persistent().extend_ttl(key, 60 * DAY_LEDGERS, 120 * DAY_LEDGERS);
}
fn get_chat(env: &Env, id: u32) -> Result<Chat, Error> { env.storage().persistent().get(&Key::Chat(id)).ok_or(Error::NoChat) }
fn get_ask(env: &Env, id: u32) -> Result<Ask, Error> { env.storage().persistent().get(&Key::Ask(id)).ok_or(Error::NoAsk) }

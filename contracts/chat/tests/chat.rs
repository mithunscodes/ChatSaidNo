//! Every vote here is a real zero-knowledge proof, made by `npm run fixtures` with the library the
//! web page uses. The contract is registered at the address those votes were made for.
use chat_said_no::{secret::Proof, ChatSaidNo, ChatSaidNoClient, Error, State};
use ed25519_dalek::{Signer, SigningKey};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    xdr::ToXdr, Address, Bytes, BytesN, Env, Vec,
};

const HERE: &str = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const DAY: u64 = 86_400;

struct World { env: Env, id: Address, token: Address, owner: Address, shop: Address, key: SigningKey }

fn unhex<const N: usize>(env: &Env, s: &str) -> BytesN<N> {
    let raw: std::vec::Vec<u8> = (0..s.len()).step_by(2).map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap()).collect();
    BytesN::from_array(env, &raw.try_into().unwrap())
}
fn row(name: &str) -> std::vec::Vec<&'static str> {
    include_str!("votes.txt").lines().map(|l| l.split('|').collect::<std::vec::Vec<_>>()).find(|r| r[0] == name).unwrap()[1..].to_vec()
}

fn world() -> World {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1000 * DAY);
    let id = env.register_at(&Address::from_str(&env, HERE), ChatSaidNo, ());
    let token = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    let owner = Address::generate(&env);
    StellarAssetClient::new(&env, &token).mint(&owner, &10_000);
    World { id, token, shop: Address::generate(&env), owner, key: SigningKey::from_bytes(&[9; 32]), env }
}
impl World {
    fn c(&self) -> ChatSaidNoClient<'_> { ChatSaidNoClient::new(&self.env, &self.id) }
    fn has(&self, who: &Address) -> i128 { TokenClient::new(&self.env, &self.token).balance(who) }
    fn friend(&self, i: usize) -> BytesN<32> { unhex(&self.env, row("friends")[0].split(',').nth(i).unwrap()) }
    fn invited(&self, chat: u32, friend: &BytesN<32>) -> BytesN<64> {
        let mut m = std::vec::Vec::from(&b"chat-said-no:join"[..]);
        m.extend(self.id.clone().to_xdr(&self.env).iter());
        m.extend(chat.to_be_bytes());
        m.extend(friend.to_array());
        BytesN::from_array(&self.env, &self.key.sign(&m).to_bytes())
    }
    fn open(&self) -> u32 { self.c().open(&self.owner, &self.token, &BytesN::from_array(&self.env, &self.key.verifying_key().to_bytes()), &(1007 * DAY)) }
    fn join(&self, chat: u32, i: usize) { let f = self.friend(i); self.c().join(&chat, &f, &self.invited(chat, &f)); }
    /// A started chat with `n` friends, 5,000 in the pot, and one purchase of 2,400 being voted on.
    fn asking(&self, n: usize) -> u32 {
        let chat = self.open();
        for i in 0..n { self.join(chat, i); }
        self.c().start(&chat);
        self.c().top_up(&chat, &self.owner, &5_000);
        self.c().ask(&chat, &2_400, &self.shop, &Bytes::from_slice(&self.env, b"locked words"), &600)
    }
    fn proof(&self, name: &str) -> (BytesN<32>, Proof) {
        let r = row(name);
        (unhex(&self.env, r[0]), Proof { a: unhex(&self.env, r[1]), b: unhex(&self.env, r[2]), c: unhex(&self.env, r[3]) })
    }
    /// Friend `i` votes on `ask`, with reply number `i` (as the fixtures were made).
    fn vote(&self, ask: u32, i: usize, yes: bool) -> State {
        let (tag, p) = self.proof(&std::format!("{ask}.{i}.{}", if yes { "yes" } else { "no" }));
        self.c().vote(&ask, &yes, &(i as u32), &tag, &p).state
    }
}

#[test]
fn stellar_works_out_the_same_group_as_the_library() {
    let w = world();
    let ask = w.asking(5);
    let chat = w.c().asked(&ask).chat;
    assert_eq!(w.c().chat(&chat).group, Some(unhex(&w.env, row("group")[0])));
}

#[test]
fn a_majority_yes_buys_it() {
    let w = world();
    let ask = w.asking(5);
    assert_eq!((w.vote(ask, 0, true), w.vote(ask, 1, false), w.vote(ask, 2, true)), (State::Voting, State::Voting, State::Voting));
    assert_eq!(w.has(&w.shop), 0);
    assert_eq!(w.vote(ask, 3, true), State::Bought);
    assert_eq!((w.has(&w.shop), w.c().chat(&0).pot, w.c().chat(&0).saved), (2_400, 2_600, 0));
}

#[test]
fn a_no_goes_to_savings_the_moment_it_is_certain() {
    let w = world();
    let ask = w.asking(5);
    w.vote(ask, 0, false);
    w.vote(ask, 1, true);
    assert_eq!(w.vote(ask, 2, false), State::Voting);
    assert_eq!(w.vote(ask, 3, false), State::Blocked);
    assert_eq!((w.has(&w.shop), w.c().chat(&0).pot, w.c().chat(&0).saved), (0, 2_600, 2_400));
    let (tag, p) = w.proof("0.4.yes");
    assert_eq!(w.c().try_vote(&ask, &true, &4, &tag, &p), Err(Ok(Error::Over)), "too late to vote");
}

#[test]
fn one_friend_one_vote() {
    let w = world();
    let ask = w.asking(5);
    w.vote(ask, 0, false);
    for kind in ["0.0.no", "0.0.yes"] {
        let (tag, p) = w.proof(kind);
        assert_eq!(w.c().try_vote(&ask, &(kind == "0.0.yes"), &0, &tag, &p), Err(Ok(Error::AlreadyVoted)));
    }
}

#[test]
fn a_vote_cannot_be_changed_borrowed_or_made_up() {
    let w = world();
    let ask = w.asking(5);
    let (tag, p) = w.proof("0.0.no");
    let no = |yes: bool, reply: u32, tag: &BytesN<32>, p: &Proof| w.c().try_vote(&ask, &yes, &reply, tag, p);
    assert_eq!(no(true, 0, &tag, &p), Err(Ok(Error::NotAFriend)), "flipped to yes");
    assert_eq!(no(false, 3, &tag, &p), Err(Ok(Error::NotAFriend)), "reply swapped");
    let mut t = tag.to_array();
    t[31] ^= 1;
    assert_eq!(no(false, 0, &BytesN::from_array(&w.env, &t), &p), Err(Ok(Error::NotAFriend)), "new tag to vote again");
    let (tag, p) = w.proof("outsider");
    assert_eq!(no(true, 0, &tag, &p), Err(Ok(Error::NotAFriend)), "outsider with their own group");
    let (tag, p) = w.proof("1.2.yes");
    assert_eq!(no(true, 2, &tag, &p), Err(Ok(Error::NotAFriend)), "vote for a different purchase");
    assert_eq!((w.c().asked(&ask).yes, w.c().asked(&ask).no), (0, 0));
}

#[test]
fn the_same_tag_written_a_second_way_is_refused() {
    let w = world();
    let ask = w.asking(5);
    let (tag, p) = w.proof("0.0.no");
    let field: [u8; 32] = unhex::<32>(&w.env, "30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001").to_array();
    let (mut twin, mut carry) = (tag.to_array(), 0u16);
    for i in (0..32).rev() { let s = twin[i] as u16 + field[i] as u16 + carry; twin[i] = s as u8; carry = s >> 8; }
    assert_eq!(carry, 0);
    assert_eq!(w.c().try_vote(&ask, &false, &0, &BytesN::from_array(&w.env, &twin), &p), Err(Ok(Error::NotAFriend)));
}

#[test]
fn someone_not_in_this_chat_cannot_vote_in_it() {
    let w = world();
    let ask = w.asking(3); // the fixtures' group has five friends, so none of its votes fit this one
    let (tag, p) = w.proof("0.0.yes");
    assert_eq!(w.c().try_vote(&ask, &true, &0, &tag, &p), Err(Ok(Error::NotAFriend)));
}

#[test]
fn silence_means_no() {
    let w = world();
    let ask = w.asking(5);
    w.vote(ask, 0, true);
    w.vote(ask, 1, true);
    assert_eq!(w.c().try_time_up(&ask), Err(Ok(Error::StillVoting)));
    w.env.ledger().set_timestamp(1000 * DAY + 601);
    let (tag, p) = w.proof("0.2.yes");
    assert_eq!(w.c().try_vote(&ask, &true, &2, &tag, &p), Err(Ok(Error::Over)));
    assert_eq!(w.c().time_up(&ask).state, State::Blocked);
    assert_eq!(w.c().chat(&0).saved, 2_400);
    assert_eq!(w.c().try_time_up(&ask), Err(Ok(Error::Over)), "saved only once");
}

#[test]
fn two_purchases_do_not_mix() {
    let w = world();
    let first = w.asking(5);
    let second = w.c().ask(&0, &2_600, &w.shop, &Bytes::new(&w.env), &600);
    assert_eq!(w.c().try_ask(&0, &1, &w.shop, &Bytes::new(&w.env), &600), Err(Ok(Error::PotTooSmall)), "money already waiting on a vote");
    for i in 0..3 { w.vote(first, i, false); }
    for i in 0..3 { w.vote(second, i, true); }
    assert_eq!((w.c().asked(&first).state, w.c().asked(&second).state), (State::Blocked, State::Bought));
    assert_eq!((w.has(&w.shop), w.c().chat(&0).saved, w.c().chat(&0).pot), (2_600, 2_400, 0));
}

#[test]
fn you_cannot_sneak_in_your_own_yes() {
    let w = world();
    let chat = w.open();
    for i in 0..3 { w.join(chat, i); }
    let f = w.friend(0);
    assert_eq!(w.c().try_join(&chat, &f, &w.invited(chat, &f)), Err(Ok(Error::AlreadyIn)));
    let f = w.friend(3);
    assert!(w.c().try_join(&chat, &f, &w.invited(chat + 1, &f)).is_err(), "invite for another chat");
    assert!(w.c().try_join(&chat, &w.friend(4), &w.invited(chat, &f)).is_err(), "somebody else's invite");
    w.c().start(&chat);
    assert_eq!(w.c().try_join(&chat, &f, &w.invited(chat, &f)), Err(Ok(Error::Started)));
    assert_eq!(w.c().try_start(&chat), Err(Ok(Error::Started)));
}

#[test]
fn two_friends_are_not_enough_for_a_secret() {
    let w = world();
    let chat = w.open();
    w.join(chat, 0);
    w.join(chat, 1);
    assert_eq!(w.c().try_start(&chat), Err(Ok(Error::BadFriends)));
    w.c().top_up(&chat, &w.owner, &100);
    assert_eq!(w.c().try_ask(&chat, &50, &w.shop, &Bytes::new(&w.env), &600), Err(Ok(Error::NotStarted)));
}

#[test]
fn the_money_comes_home_on_the_date_and_not_before() {
    let w = world();
    let ask = w.asking(5);
    for i in 0..3 { w.vote(ask, i, false); }
    w.env.ledger().set_timestamp(1007 * DAY - 1);
    assert_eq!(w.c().try_take_home(&0), Err(Ok(Error::Locked)));
    w.env.ledger().set_timestamp(1007 * DAY);
    assert_eq!(w.c().take_home(&0), 5_000);
    assert_eq!(w.has(&w.owner), 10_000);
    assert_eq!(w.c().try_take_home(&0), Err(Ok(Error::PotTooSmall)));
}

#[test]
fn money_waiting_on_a_vote_is_never_lost() {
    let w = world();
    let ask = w.asking(5);
    w.env.ledger().set_timestamp(1008 * DAY);
    assert_eq!(w.c().take_home(&0), 2_600);
    w.c().time_up(&ask);
    assert_eq!(w.c().take_home(&0), 2_400);
    assert_eq!((w.has(&w.owner), w.has(&w.id)), (10_000, 0));
}

#[test]
fn only_the_owner_can_ask_start_or_take_home() {
    let w = world();
    w.asking(5);
    w.env.set_auths(&[]);
    assert!(w.c().try_ask(&0, &10, &w.shop, &Bytes::new(&w.env), &600).is_err());
    assert!(w.c().try_top_up(&0, &w.owner, &10).is_err());
    w.env.ledger().set_timestamp(1008 * DAY);
    assert!(w.c().try_take_home(&0).is_err());
}

#[test]
fn silly_numbers_are_refused() {
    let w = world();
    w.asking(5);
    let (b, none) = (Bytes::new(&w.env), Vec::<u32>::new(&w.env));
    for (price, secs) in [(0, 600), (-5, 600), (10, 9), (10, 86_401)] { assert_eq!(w.c().try_ask(&0, &price, &w.shop, &b, &secs), Err(Ok(Error::BadNumber))); }
    assert_eq!(w.c().try_top_up(&0, &w.owner, &-1), Err(Ok(Error::BadNumber)));
    assert_eq!(w.c().try_ask(&0, &10, &w.shop, &Bytes::from_array(&w.env, &[0; 513]), &600), Err(Ok(Error::BadNumber)));
    assert_eq!(w.c().try_ask(&9, &10, &w.shop, &b, &600), Err(Ok(Error::NoChat)));
    assert_eq!(w.c().try_asked(&9), Err(Ok(Error::NoAsk)));
    assert_eq!(w.c().asked(&0).replies, none);
}

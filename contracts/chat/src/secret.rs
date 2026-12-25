//! Checks a secret vote: "I am one of these friends, and this is my only vote on this purchase",
//! without learning which friend it is.
//!
//! These are Semaphore v4 proofs (Groth16 over BN254). The check is adapted from
//! edenbd1/semaphore-stellar (MIT), and the key in `vk.rs` comes from Semaphore's public ceremony.
use soroban_poseidon::poseidon_hash;
use soroban_sdk::{
    contracttype,
    crypto::bn254::{Bn254Fr, Bn254G1Affine, Bn254G2Affine},
    vec, Bytes, BytesN, Env, Vec, U256,
};

use crate::vk;

/// The size of the number field. Anything at or above it has a second spelling, which would let one
/// friend's tag be written two ways and counted twice.
const FIELD: [u8; 32] = [
    0x30, 0x64, 0x4e, 0x72, 0xe1, 0x31, 0xa0, 0x29, 0xb8, 0x50, 0x45, 0xb6, 0x81, 0x81, 0x58, 0x5d, 0x28, 0x33, 0xe8, 0x48, 0x79, 0xb9,
    0x70, 0x91, 0x43, 0xe1, 0xf5, 0x93, 0xf0, 0x00, 0x00, 0x01,
];

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Proof {
    pub a: BytesN<64>,
    pub b: BytesN<128>,
    pub c: BytesN<64>,
}

pub fn in_field(v: &BytesN<32>) -> bool {
    v.to_array() < FIELD
}

/// The group's fingerprint, worked out here from the visible list so nobody can hide a voter in it.
/// (Semaphore's LeanIMT: hash neighbours in pairs, and an odd one out moves up as it is.)
pub fn fingerprint(env: &Env, friends: &Vec<BytesN<32>>) -> BytesN<32> {
    let mut row = Vec::new(env);
    for f in friends.iter() {
        row.push_back(U256::from_be_bytes(env, &f.into()));
    }
    while row.len() > 1 {
        let mut up = Vec::new(env);
        for i in (0..row.len()).step_by(2) {
            let left = row.get_unchecked(i);
            up.push_back(match row.get(i + 1) {
                Some(right) => poseidon_hash::<3, Bn254Fr>(env, &vec![env, left, right]),
                None => left,
            });
        }
        row = up;
    }
    row.get_unchecked(0).to_be_bytes().try_into().unwrap()
}

/// `tag` is the same if the same friend votes twice on one purchase, and unlinkable otherwise.
pub fn holds(env: &Env, group: &BytesN<32>, tag: &BytesN<32>, message: u32, scope: &BytesN<32>, proof: &Proof) -> bool {
    if !in_field(tag) {
        return false;
    }
    let mut said = [0u8; 32];
    said[28..].copy_from_slice(&message.to_be_bytes());
    let signals = [group.clone(), tag.clone(), squeeze(env, &BytesN::from_array(env, &said)), squeeze(env, scope)];
    let bn = env.crypto().bn254();
    let g1 = |p: &[u8; 64]| Bn254G1Affine::from_bytes(BytesN::from_array(env, p));
    let g2 = |p: &[u8; 128]| Bn254G2Affine::from_bytes(BytesN::from_array(env, p));
    let mut x = g1(&vk::IC[0]);
    for (s, p) in signals.iter().zip(&vk::IC[1..]) {
        x = bn.g1_add(&x, &bn.g1_mul(&g1(p), &Bn254Fr::from_bytes(s.clone())));
    }
    bn.pairing_check(
        vec![env, -Bn254G1Affine::from_bytes(proof.a.clone()), g1(&vk::ALPHA), x, Bn254G1Affine::from_bytes(proof.c.clone())],
        vec![env, Bn254G2Affine::from_bytes(proof.b.clone()), g2(&vk::BETA), g2(&vk::GAMMA), g2(&vk::DELTA)],
    )
}

/// Semaphore's way of fitting a number into the field: keccak256, then drop the last byte.
fn squeeze(env: &Env, v: &BytesN<32>) -> BytesN<32> {
    shorten(env, env.crypto().keccak256(&Bytes::from_array(env, &v.to_array())).to_array())
}

pub fn shorten(env: &Env, mut h: [u8; 32]) -> BytesN<32> {
    h.copy_within(0..31, 1);
    h[0] = 0;
    BytesN::from_array(env, &h)
}

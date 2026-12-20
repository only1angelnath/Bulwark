#![cfg(test)]
extern crate std;

use crate::{MlDsa65SigData, MlDsa65Verifier, MlDsa65VerifierClient, CTX};
use ml_dsa::{ExpandedSigningKey, MlDsa65};
use soroban_sdk::{Bytes, BytesN, Env};

fn key(seed: u8) -> ExpandedSigningKey<MlDsa65> {
    ExpandedSigningKey::from_seed(&[seed; 32].into())
}
fn pk(k: &ExpandedSigningKey<MlDsa65>) -> [u8; 1952] {
    k.verifying_key().encode().into()
}
fn sign(k: &ExpandedSigningKey<MlDsa65>, msg: &[u8], ctx: &[u8]) -> [u8; 3309] {
    k.sign_deterministic(msg, ctx).unwrap().encode().into()
}
fn key_data(e: &Env, pk: &[u8; 1952]) -> BytesN<32> {
    e.crypto().sha256(&Bytes::from_slice(e, pk)).to_bytes()
}

struct Fx {
    e: Env,
    c: MlDsa65VerifierClient<'static>,
}
fn fx() -> Fx {
    let e = Env::default();
    let id = e.register(MlDsa65Verifier, ());
    let c = MlDsa65VerifierClient::new(&e, &id);
    Fx { e, c }
}

const HASH: [u8; 32] = [7u8; 32];

fn sigdata(e: &Env, pk: &[u8; 1952], sig: &[u8; 3309]) -> MlDsa65SigData {
    MlDsa65SigData {
        public_key: BytesN::from_array(e, pk),
        signature: BytesN::from_array(e, sig),
    }
}

#[test]
fn valid_signature_is_accepted() {
    let f = fx();
    let k = key(1);
    let p = pk(&k);
    let s = sign(&k, &HASH, CTX);
    let ok = f.c.verify(&Bytes::from_slice(&f.e, &HASH), &key_data(&f.e, &p), &sigdata(&f.e, &p, &s));
    assert!(ok);
}

#[test]
fn key_data_that_does_not_match_the_public_key_is_rejected() {
    let f = fx();
    let k = key(1);
    let other = key(2);
    let p = pk(&k);
    let s = sign(&k, &HASH, CTX);
    let wrong_kd = key_data(&f.e, &pk(&other));
    let ok = f.c.verify(&Bytes::from_slice(&f.e, &HASH), &wrong_kd, &sigdata(&f.e, &p, &s));
    assert!(!ok);
}

#[test]
fn bit_flipped_signature_is_rejected() {
    let f = fx();
    let k = key(1);
    let p = pk(&k);
    let mut s = sign(&k, &HASH, CTX);
    s[10] ^= 1;
    let r = f.c.try_verify(&Bytes::from_slice(&f.e, &HASH), &key_data(&f.e, &p), &sigdata(&f.e, &p, &s));
    assert!(!matches!(r, Ok(Ok(true))));
}

#[test]
fn signature_over_a_different_hash_is_rejected() {
    let f = fx();
    let k = key(1);
    let p = pk(&k);
    let s = sign(&k, &[9u8; 32], CTX);
    let r = f.c.try_verify(&Bytes::from_slice(&f.e, &HASH), &key_data(&f.e, &p), &sigdata(&f.e, &p, &s));
    assert!(!matches!(r, Ok(Ok(true))));
}

#[test]
fn wrong_context_string_is_rejected() {
    let f = fx();
    let k = key(1);
    let p = pk(&k);
    let s = sign(&k, &HASH, b"manatee-wallet/v1");
    let r = f.c.try_verify(&Bytes::from_slice(&f.e, &HASH), &key_data(&f.e, &p), &sigdata(&f.e, &p, &s));
    assert!(!matches!(r, Ok(Ok(true))));
}

#[test]
fn canonicalize_key_returns_the_key_data_bytes() {
    let f = fx();
    let kd = key_data(&f.e, &pk(&key(1)));
    let canon = f.c.canonicalize_key(&kd);
    assert_eq!(canon, Bytes::from(kd));
}

#[test]
fn batch_canonicalize_key_matches_single_calls_in_order() {
    let f = fx();
    let a = key_data(&f.e, &pk(&key(1)));
    let b = key_data(&f.e, &pk(&key(2)));
    let out = f.c.batch_canonicalize_key(&soroban_sdk::vec![&f.e, a.clone(), b.clone()]);
    assert_eq!(out.len(), 2);
    assert_eq!(out.get(0).unwrap(), Bytes::from(a));
    assert_eq!(out.get(1).unwrap(), Bytes::from(b));
}

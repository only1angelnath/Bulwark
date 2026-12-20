//! ML-DSA-65 verifier for OpenZeppelin smart accounts (External signers).
//!
//! Original code, written against the public `Verifier` trait shape only:
//! `verify(e, hash, key_data, sig_data) -> bool`. It does not copy any
//! third-party verifier.
//!
//! - `key_data`: sha256(ML-DSA-65 public key). 32 bytes fits OZ's key-data limit.
//! - `sig_data`: the full public key and the signature.
//! - Stateless and not upgradable (this is what Bulwark's BYP-005 asks for).
//! - FIPS 204 context is fixed to `bulwark/v1`, same as the Guard Vault.
//!
//! Note: the host function traps on a bad signature instead of returning false.
//! A trap still rejects the authorization, so this is fail-closed.
//!
//! VERIFY on first build: `Hash<32>` -> `BytesN<32>` and `BytesN` -> `Bytes` conversions.
#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Bytes, BytesN, Env};

pub const CTX: &[u8] = b"bulwark/v1";

#[contracttype]
#[derive(Clone)]
pub struct MlDsa65SigData {
    pub public_key: BytesN<1952>,
    pub signature: BytesN<3309>,
}

#[contract]
pub struct MlDsa65Verifier;

#[contractimpl]
impl MlDsa65Verifier {
    pub fn verify(e: Env, hash: Bytes, key_data: BytesN<32>, sig_data: MlDsa65SigData) -> bool {
        let pk_bytes: Bytes = sig_data.public_key.clone().into();
        let digest: BytesN<32> = e.crypto().sha256(&pk_bytes).to_bytes();
        if digest != key_data {
            return false;
        }
        let ctx = Bytes::from_slice(&e, CTX);
        e.crypto()
            .ml_dsa_65_verify(&sig_data.public_key, &hash, &sig_data.signature, &ctx);
        true
    }
}

#[cfg(test)]
mod test;

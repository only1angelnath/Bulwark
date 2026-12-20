//! ML-DSA-65 verifier for OpenZeppelin smart accounts (External signers).
//!
//! Original code, written against the public `Verifier` trait shape only
//! (`verify`, `canonicalize_key`, `batch_canonicalize_key`). It does not copy
//! any third-party verifier.
//!
//! - `key_data`: sha256(ML-DSA-65 public key). 32 bytes fits OZ's key-data limit.
//! - `sig_data`: raw `Bytes` = public key (1952) || signature (3309). The OZ
//!   account passes signature data to verifiers as plain `Bytes`.
//! - Canonical key form: the key data itself (the hash), as bytes.
//! - Stateless and not upgradable (this is what Bulwark's BYP-005 asks for).
//! - FIPS 204 context is fixed to `bulwark/v1`, same as the Guard Vault.
//!
//! Note: the host function traps on a bad signature instead of returning false.
//! A trap still rejects the authorization, so this is fail-closed.
#![no_std]

use soroban_sdk::{contract, contractimpl, Bytes, BytesN, Env, Vec};

pub const CTX: &[u8] = b"bulwark/v1";
pub const PK_LEN: u32 = 1952;
pub const SIG_LEN: u32 = 3309;

#[contract]
pub struct MlDsa65Verifier;

#[contractimpl]
impl MlDsa65Verifier {
    pub fn verify(e: Env, hash: Bytes, key_data: BytesN<32>, sig_data: Bytes) -> bool {
        if sig_data.len() != PK_LEN + SIG_LEN {
            return false;
        }
        let pk_bytes = sig_data.slice(0..PK_LEN);
        let sig_bytes = sig_data.slice(PK_LEN..PK_LEN + SIG_LEN);
        let digest: BytesN<32> = e.crypto().sha256(&pk_bytes).to_bytes();
        if digest != key_data {
            return false;
        }
        let pk = match BytesN::<1952>::try_from(pk_bytes) {
            Ok(k) => k,
            Err(_) => return false,
        };
        let sig = match BytesN::<3309>::try_from(sig_bytes) {
            Ok(s) => s,
            Err(_) => return false,
        };
        let ctx = Bytes::from_slice(&e, CTX);
        e.crypto().ml_dsa_65_verify(&pk, &hash, &sig, &ctx);
        true
    }

    /// Canonical byte form of a signer's key data (used by the account to
    /// detect duplicate signers).
    pub fn canonicalize_key(_e: Env, key_data: BytesN<32>) -> Bytes {
        key_data.into()
    }

    pub fn batch_canonicalize_key(e: Env, keys_data: Vec<BytesN<32>>) -> Vec<Bytes> {
        let mut out: Vec<Bytes> = Vec::new(&e);
        for k in keys_data.iter() {
            out.push_back(k.into());
        }
        out
    }
}

#[cfg(test)]
mod test;

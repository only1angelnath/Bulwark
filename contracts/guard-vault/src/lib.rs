//! Guard Vault: a contract account with canary-gated tightening.
//! Spec: internal/CONTRACT_SPEC.md. Status: SKELETON, not yet compiled or deployed.
#![cfg_attr(not(test), no_std)]

mod auth;
mod error;
pub mod policy;
mod storage;
pub mod types;

#[cfg(test)]
mod test;

use error::Error;
use soroban_sdk::{
    auth::{Context, CustomAccountInterface},
    contract, contractevent, contractimpl,
    crypto::Hash,
    Bytes, BytesN, Env, Vec,
};
use types::*;

#[contract]
pub struct GuardVault;

/// Emitted when a signer is added. Carries the id only, never the full key.
#[contractevent]
pub struct SignerAdded {
    pub key_id: BytesN<32>,
}

fn signer_id(env: &Env, alg: Alg, key: &Bytes) -> BytesN<32> {
    let tag: u32 = match alg {
        Alg::Ed25519 => 0,
        Alg::MlDsa44 => 1,
        Alg::MlDsa65 => 2,
        Alg::MlDsa87 => 3,
    };
    let mut buf = Bytes::new(env);
    buf.push_back(tag as u8);
    buf.append(key);
    env.crypto().sha256(&buf).to_bytes()
}

fn self_auth(env: &Env) {
    // Routes through __check_auth, where these calls classify as Sensitive.
    env.current_contract_address().require_auth();
    storage::bump_instance(env);
}

#[contractimpl]
impl GuardVault {
    pub fn __constructor(env: Env, classical_key: BytesN<32>, ctx: Bytes, timelock_ledgers: u32) {
        let key: Bytes = classical_key.into();
        let id = signer_id(&env, Alg::Ed25519, &key);
        storage::put_signer(
            &env,
            &id,
            &SignerRec { alg: Alg::Ed25519, key, added_ledger: env.ledger().sequence() },
        );
        storage::set_signer_ids(&env, &soroban_sdk::vec![&env, id.clone()]);
        env.storage().instance().set(&DataKey::Config, &Config { version: 1, ctx, timelock_ledgers });
        storage::set_phase(&env, Phase::Legacy);
        storage::set_counts(&env, &Counts { classical: 1, pq: 0 });
    }

    // ---- admin (Sensitive) ----

    pub fn add_signer(env: Env, alg: Alg, key: Bytes) -> Result<BytesN<32>, Error> {
        self_auth(&env);
        if key.len() != alg.sizes().0 {
            return Err(Error::BadKeyLength);
        }
        let id = signer_id(&env, alg, &key);
        if storage::has_signer(&env, &id) {
            return Err(Error::SignerExists);
        }
        storage::put_signer(&env, &id, &SignerRec { alg, key, added_ledger: env.ledger().sequence() });
        let mut ids = storage::signer_ids(&env);
        ids.push_back(id.clone());
        storage::set_signer_ids(&env, &ids);
        let mut c = storage::counts(&env)?;
        if alg.is_pq() { c.pq += 1 } else { c.classical += 1 }
        storage::set_counts(&env, &c);
        if alg.is_pq() && storage::phase(&env)? == Phase::Legacy {
            storage::set_phase(&env, Phase::PqAdded);
        }
        // Event carries the id only, never the full key (per-tx event size limit).
        SignerAdded { key_id: id.clone() }.publish(&env);
        Ok(id)
    }

    pub fn remove_signer(env: Env, id: BytesN<32>) -> Result<(), Error> {
        self_auth(&env);
        let rec = storage::signer(&env, &id)?;
        let mut c = storage::counts(&env)?;
        if rec.alg.is_pq() { c.pq -= 1 } else { c.classical -= 1 }
        // Lockout guard, enforced on-chain.
        if !policy::phase_is_live(storage::phase(&env)?, &c) {
            return Err(Error::WouldLockOut);
        }
        storage::del_signer(&env, &id);
        let mut ids = storage::signer_ids(&env);
        if let Some(i) = ids.first_index_of(&id) {
            ids.remove(i);
        }
        storage::set_signer_ids(&env, &ids);
        storage::set_counts(&env, &c);
        if let Some(cn) = storage::canary(&env) {
            if cn.signer_id == id {
                env.storage().instance().remove(&DataKey::Canary);
            }
        }
        Ok(())
    }

    pub fn begin_tighten(env: Env, target: Phase) -> Result<(), Error> {
        self_auth(&env);
        if storage::pending(&env).is_some() {
            return Err(Error::PendingExists);
        }
        let cn = storage::canary(&env).ok_or(Error::NoCanary)?;
        let rec = storage::signer(&env, &cn.signer_id)?; // canary signer must still exist
        if cn.ledger < rec.added_ledger {
            return Err(Error::CanaryStale);
        }
        if !policy::can_advance(storage::phase(&env)?, target, &storage::counts(&env)?) {
            return Err(Error::NotForward);
        }
        let at = env.ledger().sequence() + storage::config(&env)?.timelock_ledgers;
        env.storage().instance().set(&DataKey::Pending, &Pending { target, executable_at: at });
        Ok(())
    }

    pub fn finalize_tighten(env: Env) -> Result<(), Error> {
        self_auth(&env);
        let p = storage::pending(&env).ok_or(Error::NoPending)?;
        if env.ledger().sequence() < p.executable_at {
            return Err(Error::TimelockActive);
        }
        if !policy::can_advance(storage::phase(&env)?, p.target, &storage::counts(&env)?) {
            return Err(Error::NotForward);
        }
        storage::set_phase(&env, p.target);
        env.storage().instance().remove(&DataKey::Pending);
        Ok(())
    }

    pub fn cancel_tighten(env: Env) -> Result<(), Error> {
        self_auth(&env);
        storage::pending(&env).ok_or(Error::NoPending)?;
        env.storage().instance().remove(&DataKey::Pending);
        Ok(())
    }

    pub fn upgrade(env: Env, wasm_hash: BytesN<32>) {
        self_auth(&env);
        env.deployer()
            .update_current_contract(soroban_sdk::ContractExecutable::Wasm(wasm_hash));
    }

    // ---- canary (PqOnly, always) ----

    /// A deliberate no-op write that must be signed by an ML-DSA signer alone.
    /// If it lands, client signing, the auth entry and host verification are proven end to end.
    pub fn record_canary(env: Env, signer_id: BytesN<32>) -> Result<(), Error> {
        self_auth(&env);
        let rec = storage::signer(&env, &signer_id)?;
        if !rec.alg.is_pq() {
            return Err(Error::WrongSignerKind);
        }
        env.storage()
            .instance()
            .set(&DataKey::Canary, &Canary { ledger: env.ledger().sequence(), signer_id });
        if storage::phase(&env)? == Phase::PqAdded {
            storage::set_phase(&env, Phase::CanaryOk);
        }
        Ok(())
    }

    // ---- views ----

    pub fn phase(env: Env) -> Result<Phase, Error> { storage::phase(&env) }
    pub fn counts(env: Env) -> Result<Counts, Error> { storage::counts(&env) }
    pub fn pending(env: Env) -> Option<Pending> { storage::pending(&env) }
    pub fn canary(env: Env) -> Option<Canary> { storage::canary(&env) }
    pub fn config(env: Env) -> Result<Config, Error> { storage::config(&env) }
    /// Every registered signer id, so clients can list and inspect signers.
    pub fn signer_ids(env: Env) -> Vec<BytesN<32>> { storage::signer_ids(&env) }
    pub fn signer(env: Env, id: BytesN<32>) -> Result<SignerRec, Error> { storage::signer(&env, &id) }
}

#[contractimpl]
impl CustomAccountInterface for GuardVault {
    type Signature = Proof;
    type Error = Error;

    #[allow(non_snake_case)]
    fn __check_auth(
        env: Env,
        signature_payload: Hash<32>,
        signature: Proof,
        auth_contexts: Vec<Context>,
    ) -> Result<(), Error> {
        auth::check(&env, signature_payload.into(), signature, auth_contexts)
    }
}

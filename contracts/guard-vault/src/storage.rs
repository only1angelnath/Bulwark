use crate::error::Error;
use crate::types::*;
use soroban_sdk::{BytesN, Env, Vec};

// TODO(spike): tune to real ledger timing. These assume ~5s ledgers.
const DAY_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY_LEDGERS;
const TTL_EXTEND_TO: u32 = 60 * DAY_LEDGERS;

pub fn bump_instance(env: &Env) {
    env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

pub fn config(env: &Env) -> Result<Config, Error> {
    env.storage().instance().get(&DataKey::Config).ok_or(Error::NotInitialized)
}
pub fn phase(env: &Env) -> Result<Phase, Error> {
    env.storage().instance().get(&DataKey::Phase).ok_or(Error::NotInitialized)
}
pub fn set_phase(env: &Env, p: Phase) {
    env.storage().instance().set(&DataKey::Phase, &p);
}
pub fn counts(env: &Env) -> Result<Counts, Error> {
    env.storage().instance().get(&DataKey::Counts).ok_or(Error::NotInitialized)
}
pub fn set_counts(env: &Env, c: &Counts) {
    env.storage().instance().set(&DataKey::Counts, c);
}
pub fn canary(env: &Env) -> Option<Canary> {
    env.storage().instance().get(&DataKey::Canary)
}
pub fn pending(env: &Env) -> Option<Pending> {
    env.storage().instance().get(&DataKey::Pending)
}

pub fn signer_ids(env: &Env) -> Vec<BytesN<32>> {
    env.storage().instance().get(&DataKey::SignerIds).unwrap_or(Vec::new(env))
}
pub fn set_signer_ids(env: &Env, ids: &Vec<BytesN<32>>) {
    env.storage().instance().set(&DataKey::SignerIds, ids);
}

pub fn signer(env: &Env, id: &BytesN<32>) -> Result<SignerRec, Error> {
    let k = DataKey::Signer(id.clone());
    let rec: SignerRec = env.storage().persistent().get(&k).ok_or(Error::UnknownSigner)?;
    env.storage().persistent().extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND_TO);
    Ok(rec)
}
pub fn has_signer(env: &Env, id: &BytesN<32>) -> bool {
    env.storage().persistent().has(&DataKey::Signer(id.clone()))
}
pub fn put_signer(env: &Env, id: &BytesN<32>, rec: &SignerRec) {
    let k = DataKey::Signer(id.clone());
    env.storage().persistent().set(&k, rec);
    env.storage().persistent().extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND_TO);
}
pub fn del_signer(env: &Env, id: &BytesN<32>) {
    env.storage().persistent().remove(&DataKey::Signer(id.clone()));
}

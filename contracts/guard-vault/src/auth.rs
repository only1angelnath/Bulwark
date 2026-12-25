//! `__check_auth`: classify contexts, take the strongest requirement, verify.
//!
//! VERIFY ON DAY 1 against soroban-sdk 30.0.0: exact signatures of
//! `ed25519_verify` / `ml_dsa_*_verify`, `BytesN::try_from(Bytes)`, and how
//! `Hash<32>` converts to `Bytes` (the ml_dsa_account example uses `.into()`).

use crate::error::Error;
use crate::policy;
use crate::storage;
use crate::types::*;
use soroban_sdk::{auth::Context, Bytes, BytesN, Env, Symbol, TryFromVal, Vec};

const ADMIN_FNS: [&str; 6] = [
    "add_signer",
    "remove_signer",
    "begin_tighten",
    "finalize_tighten",
    "cancel_tighten",
    "upgrade",
];

pub fn classify(env: &Env, ctx: &Context) -> Class {
    match ctx {
        Context::Contract(c) if c.contract == env.current_contract_address() => {
            if c.fn_name == Symbol::new(env, "record_canary") {
                return Class::Canary;
            }
            for name in ADMIN_FNS.iter() {
                if c.fn_name == Symbol::new(env, name) {
                    return Class::Sensitive;
                }
            }
            Class::Routine
        }
        Context::Contract(_) => Class::Routine,
        // Contract creation host functions: treat as sensitive.
        _ => Class::Sensitive,
    }
}

/// For a canary context, the signer named in args[0] must be the one that signed.
fn canary_signer(env: &Env, ctx: &Context) -> Result<BytesN<32>, Error> {
    if let Context::Contract(c) = ctx {
        let v = c.args.get(0).ok_or(Error::BadCanaryArgs)?;
        return BytesN::<32>::try_from_val(env, &v).map_err(|_| Error::BadCanaryArgs);
    }
    Err(Error::BadCanaryArgs)
}

pub fn check(
    env: &Env,
    payload: Bytes,
    proof: Proof,
    contexts: Vec<Context>,
) -> Result<(), Error> {
    let phase = storage::phase(env)?;
    let mut need = Req::Classical;
    let mut canary_id: Option<BytesN<32>> = None;

    // A canary only proves a key, and asks for ML-DSA alone. It must never cover another call.
    if contexts.len() > 1 && contexts.iter().any(|c| classify(env, &c) == Class::Canary) {
        return Err(Error::BadCanaryArgs);
    }

    for ctx in contexts.iter() {
        let class = classify(env, &ctx);
        need = policy::strongest(need, policy::required(phase, class));
        if class == Class::Canary {
            canary_id = Some(canary_signer(env, &ctx)?);
        }
    }

    let want_classical = matches!(need, Req::Classical | Req::Both);
    let want_pq = matches!(need, Req::Both | Req::PqOnly);

    if want_classical {
        let e = single(&proof.classical)?;
        verify_classical(env, &payload, &e)?;
    }
    if want_pq {
        let e = single(&proof.pq)?;
        if let Some(id) = canary_id {
            if e.key_id != id {
                return Err(Error::BadCanaryArgs);
            }
        }
        verify_pq(env, &payload, &e)?;
    }
    Ok(())
}

/// A proof lane must hold exactly one signature when that lane is required.
fn single(v: &Vec<SigEntry>) -> Result<SigEntry, Error> {
    if v.len() != 1 {
        return Err(Error::MissingSignature);
    }
    v.get(0).ok_or(Error::MissingSignature)
}

fn verify_classical(env: &Env, payload: &Bytes, e: &SigEntry) -> Result<(), Error> {
    let rec = storage::signer(env, &e.key_id)?;
    if rec.alg != Alg::Ed25519 {
        return Err(Error::WrongSignerKind);
    }
    let key = BytesN::<32>::try_from(rec.key).map_err(|_| Error::BadKeyLength)?;
    let sig = BytesN::<64>::try_from(e.sig.clone()).map_err(|_| Error::BadKeyLength)?;
    env.crypto().ed25519_verify(&key, payload, &sig); // panics on failure
    Ok(())
}

fn verify_pq(env: &Env, payload: &Bytes, e: &SigEntry) -> Result<(), Error> {
    let rec = storage::signer(env, &e.key_id)?;
    let ctx = storage::config(env)?.ctx;
    let bad = |_| Error::BadKeyLength;
    match rec.alg {
        Alg::MlDsa44 => {
            let k = BytesN::<1312>::try_from(rec.key).map_err(bad)?;
            let s = BytesN::<2420>::try_from(e.sig.clone()).map_err(bad)?;
            env.crypto().ml_dsa_44_verify(&k, payload, &s, &ctx);
        }
        Alg::MlDsa65 => {
            let k = BytesN::<1952>::try_from(rec.key).map_err(bad)?;
            let s = BytesN::<3309>::try_from(e.sig.clone()).map_err(bad)?;
            env.crypto().ml_dsa_65_verify(&k, payload, &s, &ctx);
        }
        Alg::MlDsa87 => {
            let k = BytesN::<2592>::try_from(rec.key).map_err(bad)?;
            let s = BytesN::<4627>::try_from(e.sig.clone()).map_err(bad)?;
            env.crypto().ml_dsa_87_verify(&k, payload, &s, &ctx);
        }
        Alg::Ed25519 => return Err(Error::WrongSignerKind),
    }
    Ok(())
}

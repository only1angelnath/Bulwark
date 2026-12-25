//! Integration tests for the Guard Vault.
//!
//! Two styles are used:
//! - `f.check(...)` calls `try_invoke_contract_check_auth`, which runs our real
//!   `__check_auth` with real Ed25519 / ML-DSA-65 signatures (same approach as
//!   soroban-examples/ml_dsa_account, Apache-2.0).
//! - `f.client()` admin calls run with `mock_all_auths`, to drive the phase state
//!   machine without building full auth entries.
#![cfg(test)]
extern crate std;

use crate::types::*;
use crate::{signer_id, GuardVault, GuardVaultArgs, GuardVaultClient};
use ed25519_dalek::{Signer, SigningKey};
use ml_dsa::{ExpandedSigningKey, MlDsa65};
use soroban_sdk::{
    auth::{Context, ContractContext},
    testutils::{BytesN as _, Ledger as _},
    vec, Address, Bytes, BytesN, Env, IntoVal, Symbol, Val, Vec,
};

const CTX: &[u8] = b"bulwark/v1";
const PQ_PK_LEN: usize = 1952;
const PQ_SIG_LEN: usize = 3309;
const TIMELOCK: u32 = 10;

// ---- key helpers (deterministic seeds; test use only) ----

fn pq_key(seed: u8) -> ExpandedSigningKey<MlDsa65> {
    ExpandedSigningKey::from_seed(&[seed; 32].into())
}
fn pq_pk(e: &Env, k: &ExpandedSigningKey<MlDsa65>) -> Bytes {
    let a: [u8; PQ_PK_LEN] = k.verifying_key().encode().into();
    Bytes::from_slice(e, &a)
}
fn pq_sign(e: &Env, k: &ExpandedSigningKey<MlDsa65>, payload: &BytesN<32>, ctx: &[u8]) -> Bytes {
    let s = k
        .sign_deterministic(payload.to_array().as_slice(), ctx)
        .unwrap();
    let a: [u8; PQ_SIG_LEN] = s.encode().into();
    Bytes::from_slice(e, &a)
}
fn ed_key(seed: u8) -> SigningKey {
    SigningKey::from_bytes(&[seed; 32])
}
fn ed_pk(e: &Env, k: &SigningKey) -> BytesN<32> {
    BytesN::from_array(e, &k.verifying_key().to_bytes())
}
fn ed_sign(e: &Env, k: &SigningKey, payload: &BytesN<32>) -> Bytes {
    Bytes::from_slice(e, &k.sign(payload.to_array().as_slice()).to_bytes())
}

// ---- proof + context builders ----

fn lane(e: &Env, x: Option<SigEntry>) -> Vec<SigEntry> {
    let mut v = Vec::new(e);
    if let Some(s) = x {
        v.push_back(s);
    }
    v
}
fn proof(e: &Env, classical: Option<SigEntry>, pq: Option<SigEntry>) -> Val {
    Proof { classical: lane(e, classical), pq: lane(e, pq) }.into_val(e)
}
fn call(e: &Env, vault: &Address, f: &str) -> Vec<Context> {
    vec![
        e,
        Context::Contract(ContractContext {
            contract: vault.clone(),
            fn_name: Symbol::new(e, f),
            args: vec![e],
        }),
    ]
}
fn canary_call(e: &Env, vault: &Address, id: &BytesN<32>) -> Vec<Context> {
    vec![
        e,
        Context::Contract(ContractContext {
            contract: vault.clone(),
            fn_name: Symbol::new(e, "record_canary"),
            args: vec![e, id.into_val(e)],
        }),
    ]
}

// ---- fixture ----

struct Fx {
    env: Env,
    vault: Address,
    ed: SigningKey,
    ed_id: BytesN<32>,
    pq: ExpandedSigningKey<MlDsa65>,
    pq_id: BytesN<32>,
}

/// A fresh vault in phase Legacy with one Ed25519 signer. The PQ id is deterministic,
/// so it is known even before the PQ key is registered.
fn base() -> Fx {
    let env = Env::default();
    env.mock_all_auths();
    let ed = ed_key(1);
    let pq = pq_key(2);
    let ctx = Bytes::from_slice(&env, CTX);
    let vault = env.register(
        GuardVault,
        GuardVaultArgs::__constructor(&ed_pk(&env, &ed), &ctx, &TIMELOCK),
    );
    let ed_id = signer_id(&env, Alg::Ed25519, &Bytes::from_slice(&env, &ed_pk(&env, &ed).to_array()));
    let pq_id = signer_id(&env, Alg::MlDsa65, &pq_pk(&env, &pq));
    Fx { env, vault, ed, ed_id, pq, pq_id }
}

impl Fx {
    fn client(&self) -> GuardVaultClient<'_> {
        GuardVaultClient::new(&self.env, &self.vault)
    }
    fn payload(&self) -> BytesN<32> {
        BytesN::random(&self.env)
    }
    fn ed_entry(&self, p: &BytesN<32>) -> SigEntry {
        SigEntry { key_id: self.ed_id.clone(), sig: ed_sign(&self.env, &self.ed, p) }
    }
    fn pq_entry(&self, p: &BytesN<32>) -> SigEntry {
        SigEntry { key_id: self.pq_id.clone(), sig: pq_sign(&self.env, &self.pq, p, CTX) }
    }
    /// True if our real __check_auth accepts this proof for these contexts.
    fn check(&self, p: &BytesN<32>, pr: Val, ctxs: &Vec<Context>) -> bool {
        self.env
            .try_invoke_contract_check_auth::<soroban_sdk::Error>(&self.vault, p, pr, ctxs)
            .is_ok()
    }
    fn add_pq(&self) {
        self.client().add_signer(&Alg::MlDsa65, &pq_pk(&self.env, &self.pq));
    }
    fn advance_past_timelock(&self) {
        self.env.ledger().with_mut(|l| l.sequence_number += TIMELOCK + 1);
    }
    /// Legacy -> PqAdded -> CanaryOk -> (timelock) -> Hybrid, through the real functions.
    fn to_hybrid(&self) {
        self.add_pq();
        self.client().record_canary(&self.pq_id);
        self.client().begin_tighten(&Phase::Hybrid);
        self.advance_past_timelock();
        self.client().finalize_tighten();
    }
}

// =====================================================================
// __check_auth with real signatures
// =====================================================================

#[test]
fn legacy_classical_ok_for_sensitive() {
    let f = base();
    let p = f.payload();
    let pr = proof(&f.env, Some(f.ed_entry(&p)), None);
    assert!(f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn legacy_empty_proof_rejected() {
    let f = base();
    let p = f.payload();
    let pr = proof(&f.env, None, None);
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn hybrid_both_signatures_ok_for_sensitive() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let pr = proof(&f.env, Some(f.ed_entry(&p)), Some(f.pq_entry(&p)));
    assert!(f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn hybrid_classical_only_rejected_for_sensitive() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let pr = proof(&f.env, Some(f.ed_entry(&p)), None);
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "remove_signer")));
}

#[test]
fn hybrid_pq_only_rejected_for_sensitive() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let pr = proof(&f.env, None, Some(f.pq_entry(&p)));
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "upgrade")));
}

#[test]
fn hybrid_classical_only_ok_for_routine() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let pr = proof(&f.env, Some(f.ed_entry(&p)), None);
    assert!(f.check(&p, pr, &call(&f.env, &f.vault, "transfer")));
}

#[test]
fn hybrid_forged_classical_leg_rejected() {
    // The quantum-attacker case: right key id, signature from a different key.
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let forged = SigEntry { key_id: f.ed_id.clone(), sig: ed_sign(&f.env, &ed_key(99), &p) };
    let pr = proof(&f.env, Some(forged), Some(f.pq_entry(&p)));
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn hybrid_forged_pq_leg_rejected() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let forged = SigEntry { key_id: f.pq_id.clone(), sig: pq_sign(&f.env, &pq_key(99), &p, CTX) };
    let pr = proof(&f.env, Some(f.ed_entry(&p)), Some(forged));
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn hybrid_pq_signature_over_other_payload_rejected() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let other = f.payload();
    let stale = SigEntry { key_id: f.pq_id.clone(), sig: pq_sign(&f.env, &f.pq, &other, CTX) };
    let pr = proof(&f.env, Some(f.ed_entry(&p)), Some(stale));
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn hybrid_pq_signature_with_wrong_context_rejected() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let bad = SigEntry { key_id: f.pq_id.clone(), sig: pq_sign(&f.env, &f.pq, &p, b"other-context") };
    let pr = proof(&f.env, Some(f.ed_entry(&p)), Some(bad));
    assert!(!f.check(&p, pr, &call(&f.env, &f.vault, "add_signer")));
}

#[test]
fn canary_ok_with_pq_signature_alone() {
    let f = base();
    f.add_pq();
    let p = f.payload();
    let pr = proof(&f.env, None, Some(f.pq_entry(&p)));
    assert!(f.check(&p, pr, &canary_call(&f.env, &f.vault, &f.pq_id)));
}

#[test]
fn canary_rejects_classical_only() {
    let f = base();
    f.add_pq();
    let p = f.payload();
    let pr = proof(&f.env, Some(f.ed_entry(&p)), None);
    assert!(!f.check(&p, pr, &canary_call(&f.env, &f.vault, &f.pq_id)));
}

#[test]
fn canary_rejects_signature_from_a_different_signer_than_named() {
    let f = base();
    f.add_pq();
    let p = f.payload();
    // Arg names the ed25519 id, but the PQ lane is signed by the PQ signer.
    let pr = proof(&f.env, None, Some(f.pq_entry(&p)));
    assert!(!f.check(&p, pr, &canary_call(&f.env, &f.vault, &f.ed_id)));
}

// =====================================================================
// State machine (admin functions, mock_all_auths)
// =====================================================================

#[test]
fn first_pq_signer_moves_legacy_to_pq_added() {
    let f = base();
    assert_eq!(f.client().phase(), Phase::Legacy);
    f.add_pq();
    assert_eq!(f.client().phase(), Phase::PqAdded);
}

#[test]
fn canary_moves_pq_added_to_canary_ok() {
    let f = base();
    f.add_pq();
    f.client().record_canary(&f.pq_id);
    assert_eq!(f.client().phase(), Phase::CanaryOk);
    assert!(f.client().canary().is_some());
}

#[test]
fn begin_tighten_requires_canary() {
    let f = base();
    f.add_pq();
    assert!(f.client().try_begin_tighten(&Phase::Hybrid).is_err());
}

#[test]
fn finalize_before_timelock_fails() {
    let f = base();
    f.add_pq();
    f.client().record_canary(&f.pq_id);
    f.client().begin_tighten(&Phase::Hybrid);
    assert!(f.client().try_finalize_tighten().is_err());
    assert_eq!(f.client().phase(), Phase::CanaryOk);
}

#[test]
fn finalize_after_timelock_reaches_hybrid() {
    let f = base();
    f.to_hybrid();
    assert_eq!(f.client().phase(), Phase::Hybrid);
    assert!(f.client().pending().is_none());
}

#[test]
fn phase_never_goes_back() {
    let f = base();
    f.to_hybrid();
    assert!(f.client().try_begin_tighten(&Phase::Hybrid).is_err());
    assert!(f.client().try_begin_tighten(&Phase::CanaryOk).is_err());
    assert!(f.client().try_begin_tighten(&Phase::Legacy).is_err());
}

#[test]
fn lockout_guard_blocks_removing_last_pq_signer_in_hybrid() {
    let f = base();
    f.to_hybrid();
    assert!(f.client().try_remove_signer(&f.pq_id).is_err());
    assert_eq!(f.client().counts().pq, 1);
}

#[test]
fn lockout_guard_blocks_removing_last_classical_signer_in_hybrid() {
    let f = base();
    f.to_hybrid();
    assert!(f.client().try_remove_signer(&f.ed_id).is_err());
    assert_eq!(f.client().counts().classical, 1);
}

#[test]
fn removing_a_signer_in_legacy_is_allowed_only_if_still_satisfiable() {
    let f = base();
    f.add_pq();
    // Legacy-like phases need 1 classical signer; removing the PQ signer is fine,
    // removing the only classical one is not.
    assert!(f.client().try_remove_signer(&f.ed_id).is_err());
    assert!(f.client().try_remove_signer(&f.pq_id).is_ok());
}

#[test]
fn add_signer_rejects_wrong_key_length() {
    let f = base();
    let short = Bytes::from_slice(&f.env, &[1u8; 10]);
    assert!(f.client().try_add_signer(&Alg::MlDsa65, &short).is_err());
}

#[test]
fn add_signer_rejects_duplicate() {
    let f = base();
    f.add_pq();
    assert!(f
        .client()
        .try_add_signer(&Alg::MlDsa65, &pq_pk(&f.env, &f.pq))
        .is_err());
}

// =====================================================================
// signer_ids view
// =====================================================================

#[test]
fn signer_ids_starts_with_the_classical_signer() {
    let f = base();
    assert_eq!(f.client().signer_ids(), vec![&f.env, f.ed_id.clone()]);
}

#[test]
fn signer_ids_tracks_add_and_remove_and_every_id_resolves() {
    let f = base();
    f.add_pq();
    let ids = f.client().signer_ids();
    assert_eq!(ids, vec![&f.env, f.ed_id.clone(), f.pq_id.clone()]);
    for id in ids.iter() {
        assert!(f.client().try_signer(&id).is_ok());
    }
    f.client().remove_signer(&f.pq_id);
    assert_eq!(f.client().signer_ids(), vec![&f.env, f.ed_id.clone()]);
}

#[test]
fn signer_ids_unchanged_when_removal_is_refused() {
    let f = base();
    f.to_hybrid();
    assert!(f.client().try_remove_signer(&f.pq_id).is_err());
    assert_eq!(f.client().signer_ids(), vec![&f.env, f.ed_id.clone(), f.pq_id.clone()]);
}

#[test]
fn canary_cannot_carry_other_calls() {
    let f = base();
    f.to_hybrid();
    let p = f.payload();
    let mut ctxs = canary_call(&f.env, &f.vault, &f.pq_id);
    ctxs.append(&call(&f.env, &f.vault, "remove_signer"));
    let pr = proof(&f.env, None, Some(f.pq_entry(&p)));
    assert!(!f.check(&p, pr, &ctxs));
}

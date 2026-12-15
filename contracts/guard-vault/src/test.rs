//! Integration tests. Pure policy tests live in policy.rs (proptest).
//! Use `env.try_invoke_contract_check_auth` like soroban-examples/ml_dsa_account.
//! Sign with the `ml-dsa` dev-dependency; seeds fixed for determinism.
//!
//! Day 2-4 checklist (mark each done as it lands):
//! - [ ] hybrid proof verifies (ed25519 + ml-dsa-65 over the same payload)
//! - [ ] wrong key / wrong payload / wrong ctx are rejected
//! - [ ] Legacy -> PqAdded on first pq signer
//! - [ ] record_canary rejects a classical-only proof
//! - [ ] record_canary rejects a proof signed by a different signer than args[0]
//! - [ ] begin_tighten without canary fails (NoCanary)
//! - [ ] finalize before timelock fails (TimelockActive)
//! - [ ] remove_signer that would lock out fails (WouldLockOut)
//! - [ ] Hybrid: sensitive call with classical only is rejected
//! - [ ] upgrade keeps address and storage
//! - [ ] measure CPU + tx size for a Both proof (write numbers to docs/TESTING.md)

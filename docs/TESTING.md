# TESTING

Principle: tests exist to protect the claims we make to judges. Working product is 30 points and "claims the judges can't confirm count as not done", so what we show must be verifiable on testnet and reproducible from a clean clone.

## Layers

| Layer | Tool | What | Where |
|---|---|---|---|
| Policy unit + property | `cargo test` + proptest | Phase matrix, satisfiability, monotonicity | `contracts/guard-vault/src/policy.rs` |
| Contract integration | `cargo test` (soroban testutils, `try_invoke_contract_check_auth`, `ml-dsa` signer) | Real signatures through `__check_auth` | `contracts/guard-vault/src/test.rs` |
| Core unit (table-driven) | vitest | Scanner factors, auditor rules, planner steps | `packages/core/src/**/*.test.ts` |
| API | vitest + Hono test client | Shapes match `types.ts`, error envelope | `packages/api` |
| Testnet e2e | `scripts/e2e-testnet.sh` (to write) | Full flow with real txs, records hashes | `scripts/` |
| UI | manual checklist + component tests where cheap | States, a11y, 390px | `apps/web` |
| Demo rehearsal | `docs/SUBMISSION.md` | Runs end to end, twice, from clean | before Dec 28 |

## Invariant-to-test map (contract)

| Invariant (`docs/CONTRACT_SPEC.md`) | Test |
|---|---|
| 1. Policy always satisfiable | proptest `advance_keeps_account_live`; integration `remove_signer_would_lock_out` |
| 2. No tightening without canary | integration `begin_tighten_requires_canary` |
| 3. Phase never decreases | proptest `never_downgrades` |
| 4. Canary is PQ-only and bound to the named signer | `canary_rejects_classical_only`, `canary_rejects_other_signer` |
| 5. `remove_signer` cannot break invariant 1 | `remove_signer_would_lock_out` |
| 6. No full keys in events | `add_signer_event_is_id_only` |
| Timelock | `finalize_before_timelock_fails`, `finalize_after_timelock_ok` |
| Hybrid correctness | `hybrid_valid`, `wrong_key`, `wrong_payload`, `wrong_context`, `classical_only_rejected_in_hybrid_sensitive` |
| Upgrade | `upgrade_keeps_address_and_storage` |

Mark each row's test name as it lands; a row without a test is a gap to fix or to disclose.

## Scanner and Auditor tests

Table-driven with fixture accounts. Assert **factor ids, points, band**, non-empty `why`, caveats present. Auditor: each fixture in `docs/SCANNER_AND_AUDITOR.md` yields exactly the expected findings and `protected` verdict. Add one adversarial case per rule (a near-miss that must *not* trigger).

## Testnet fixtures

Fixture accounts live on testnet and are listed with ids in `docs/TESTING.md` (create after deploy). Scripts that create them are idempotent and use throwaway keys that are never committed.

## Conventions

- Test names state behaviour: `hybrid_rejects_forged_classical_leg`.
- Deterministic seeds for ML-DSA test keys; never reuse test seeds on real networks.
- A bug fix lands with a test that failed before.
- Avoid mocks that mirror the implementation. Prefer real contract execution in the test host.
- Do not weaken a test to make it pass; change the spec first if the spec is wrong.

## Quality gates

- CI (`.github/workflows/ci.yml`): `cargo test -p guard-vault` and `npm test` on every PR.
- A PR cannot merge with failing CI. Contract or policy changes need an updated invariant map row.
- Before submission: clean-clone run (README only), twice; all tx hashes in README re-checked on Stellar Lab.

## UI manual checklist (per screen, John)

- [ ] Loading, empty, error, success, partial states
- [ ] Light and dark; 390px and 1280px
- [ ] Keyboard-only path; visible focus; labels
- [ ] Testnet badge visible; mainnet warning works
- [ ] No seed or key appears anywhere except the backup screen
- [ ] Copy follows `docs/DESIGN.md` voice; no "safe"/"quantum-proof"

## Performance and cost checks

Simulate each contract path and record CPU instructions and tx size in `docs/TESTING.md`. If any path nears network limits, record it and the mitigation.


---

## Testnet fixtures (ids)

Fill after deploying (BE-10, BE-07). Throwaway testnet only. Never commit secrets.

| Name | Type | Address / contract id | Purpose | Expected result |
|---|---|---|---|---|
| classic-single | G account | TBD | Scanner: single key | factor `single-ed25519-signer` |
| classic-multisig | G account | TBD | Scanner: weak multisig | factor `weak-multisig` |
| classic-clawback | G account | TBD | Scanner: clawback asset | factor `clawback-asset-held` |
| oz-clean-hybrid | OZ smart account | TBD | Auditor | protected |
| oz-passkey-bypass | OZ smart account | TBD | Auditor | BYP-001 |
| oz-threshold-diluted | OZ smart account | TBD | Auditor | BYP-002 |
| oz-last-admin-gone | OZ smart account | TBD | Auditor | BYP-003 |
| demo-vault | Guard Vault | TBD | Demo flow | CanaryOk -> Hybrid |
| demo-vault-no-canary | Guard Vault | TBD | Demo: tightening rejected | `NoCanary` |


---

## Measured costs

Fill from real simulations on testnet. Do not guess. The UI cost panel reads from this.

| Setup | CPU instructions | Tx size (bytes) | Stored signer entry | Add-signer cost (XLM) | Ledger / date |
|---|---|---|---|---|---|
| Ed25519 verify | TBD | TBD | TBD | TBD | |
| ML-DSA-65 verify | TBD | TBD | TBD | TBD | |
| Hybrid (Both) | TBD | TBD | TBD | TBD | |
| Hash-only key variant | TBD | TBD | TBD | TBD | |

Reference only (Crossmint's numbers, different contract, SDK 30 test host): ML-DSA-65 about 2.74M CPU and 2172-byte stored signer, about 0.36 XLM to add.

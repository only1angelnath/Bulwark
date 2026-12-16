# Guard Vault: contract spec

Status: draft. Source of truth for `contracts/guard-vault`. Update this first, then the code.

## Purpose

A contract account (`C...`) that can hold a classical signer and ML-DSA signers, and that tightens its own authorization policy in stages, with the contract itself guaranteeing the owner cannot lock themselves out.

## Types

- `Alg`: `Ed25519 | MlDsa44 | MlDsa65 | MlDsa87`. Key/signature bytes: 32/64, 1312/2420, 1952/3309, 2592/4627.
- `Phase`: `Legacy | PqAdded | CanaryOk | Hybrid | Strict | PqOnly`. Only moves forward.
- `Req`: `Classical | Both | PqOnly`.
- `Class`: `Routine | Sensitive | Canary`.
- `Proof { classical: Vec<SigEntry>, pq: Vec<SigEntry> }` (each lane holds 0 or 1 entries; `Option<struct>` inside a `#[contracttype]` struct did not compile in soroban-sdk 30), `SigEntry { key_id, sig }`.

## Storage

Instance (TTL bumped on admin calls): `Config{version, ctx, timelock_ledgers}`, `Phase`, `Canary{ledger, signer_id}?`, `Pending{target, executable_at}?`, `Counts{classical, pq}`.
Persistent (TTL bumped on read/write): `Signer(id) -> {alg, key, added_ledger}` where `id = sha256(alg_tag || key)`.

Change from the earlier draft: no separate stored `Policy`. The requirement is derived from `Phase` by the matrix below, which removes a state that could disagree with the phase.

Open question (spike 1): store full keys (simple, more rent) or SHA-256 of key with the full key carried in each proof (less rent, about +5 KB per ML-DSA-65 auth). Decide from measured numbers and tx limits; record in `docs/TESTING.md`.

## Context string

`ctx` = `"bulwark/v1"` (ASCII), set at construction, stored in `Config`. Signers MUST sign with exactly these bytes. Document in README next to formats so other tools can match. (Existing projects each use different contexts, so signatures are not portable across them.)

## Classification (`__check_auth`)

For each auth context:
- Call to this contract's `record_canary` -> `Canary`.
- Call to this contract's `add_signer`, `remove_signer`, `begin_tighten`, `finalize_tighten`, `cancel_tighten`, `upgrade` -> `Sensitive`.
- Any other call -> `Routine`. (Stretch: per-token transfer limits promote large transfers to `Sensitive`.)
- Contract-creation host functions -> `Sensitive`.

The entry's requirement is the strongest across all its contexts.

## Phase matrix

| Phase | Routine | Sensitive | Canary |
|---|---|---|---|
| Legacy, PqAdded, CanaryOk | Classical | Classical | PqOnly |
| Hybrid | Classical | Both | PqOnly |
| Strict | Both | Both | PqOnly |
| PqOnly | PqOnly | PqOnly | PqOnly |

`Both` = a valid Ed25519 signature AND a valid ML-DSA signature, over the same `signature_payload`. `PqOnly` in phase PqOnly requires 2+ registered PQ signers (spare key).

## Functions

| Fn | Class | Behaviour |
|---|---|---|
| `__constructor(classical_key, ctx, timelock_ledgers)` | n/a | Registers the Ed25519 signer, phase Legacy |
| `add_signer(alg, key) -> id` | Sensitive | Length-checked, no duplicates; first PQ signer moves Legacy -> PqAdded |
| `remove_signer(id)` | Sensitive | Rejected with `WouldLockOut` if the current phase would become unsatisfiable |
| `record_canary(signer_id)` | Canary | Signer must be PQ; proof must be signed by that signer; stores ledger; PqAdded -> CanaryOk |
| `begin_tighten(target)` | Sensitive | Needs canary from a still-registered signer, not stale; target must be forward and satisfiable; starts timelock |
| `finalize_tighten()` | Sensitive | Only after `executable_at`; re-checks satisfiability; sets phase |
| `cancel_tighten()` | Sensitive | Clears pending |
| `upgrade(wasm_hash)` | Sensitive | Keeps address and storage |
| views | none | `phase, counts, pending, canary, config, signer` |

## Invariants (each has a test)

1. From any reachable state, the current phase's Routine and Sensitive requirements are satisfiable by registered signers.
2. Hybrid, Strict and PqOnly are unreachable without a prior successful canary.
3. Phase never decreases.
4. A canary can only be recorded by a PQ signer alone.
5. `remove_signer` cannot break invariant 1.
6. Events never carry full ML-DSA keys (per-tx event byte limit).

## Known limits

- Only contract-account authorization is post-quantum; tx source and fee payer remain Ed25519 until SDF Stage 2.
- No social recovery in v1. Losing every PQ seed in `PqOnly` locks the account, hence the 2-signer requirement. In `Hybrid`/`Strict` a lost PQ seed also blocks sensitive actions. State this in the UI.
- Not audited.

## Verify on Day 1 (marked `VERIFY` in code)

`BytesN::try_from(Bytes)` conversions, `Hash<32>` to `Bytes`, host verify function signatures, `try_invoke_contract_check_auth` usage, event API in SDK 30, TTL constants vs. ledger timing.


---

## Threat model

### Assets
User funds in the vault; ML-DSA seed; integrity of the tightening state machine.

### Adversaries
1. **Future quantum attacker**: can forge Ed25519/secp256r1 signatures, not ML-DSA. Goal: move funds or change signers.
2. **Lockout by user error**: loses a seed, removes the wrong signer, skips a step.
3. **Malicious/buggy tooling**: a wrong verifier, wrong context string, bad plan XDR.
4. **Phishing/confused-deputy**: tricks user into signing a bad plan step.

### Mitigations

| Threat | Mitigation |
|---|---|
| Forge classical sig to run sensitive actions | Hybrid/Strict/PqOnly require ML-DSA for sensitive actions |
| Quantum attacker upgrades the contract | `upgrade` is Sensitive (needs ML-DSA from Hybrid on) |
| Remove last PQ signer | `remove_signer` rejects removals that make the phase unsatisfiable |
| Skip proving PQ works | Canary required before any tightening; canary must be PQ-only and bound to the named signer |
| Hasty tightening | Timelock between begin and finalize; cancel available |
| Seed loss | Backup confirmation in UI; PqOnly needs 2+ PQ signers; documented limits |
| Wrong context string | Single documented `ctx`; tests for wrong-ctx rejection |
| Replay | Host auth framework: nonce, expiry, payload binds network + invocation tree |
| Bad plan XDR | Plan steps shown in plain language; simulated before display; user signs locally |
| Seed leaks to backend | API has no signing endpoints; architecture rule; test asserting no seed fields in any request type |

### Out of scope / residual risk

Tx source and fee payer remain Ed25519 until Stage 2. Compromised G key before migration. Unaudited code and community verifiers. Host/SDK bugs. Quantum timeline is unknown; the score is not a prediction.

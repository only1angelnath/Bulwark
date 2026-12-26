# PRD, Scope and Roadmap

Status: draft v1, Dec 15, 2026. Owners: backend owner, John.

## 1. Problem

Stellar shipped ML-DSA signature verification for contract accounts in Protocol 30 (Stage 1 of SDF's quantum preparedness plan). Stage 2 (post-quantum signers for classic accounts, target Q1 2027) and Stage 3 (readiness to retire Ed25519, target Q2 2027) are still ahead. Meanwhile:

- On Stellar a G-address *is* the Ed25519 public key, so every classic account's key is visible from creation.
- Several projects already build ML-DSA signers (Manatee Wallet, Crossmint v3, demos). Almost nobody builds tooling that tells you whether adding a signer actually protects you.
- The Stellar docs themselves list the traps: an "either/or" signer set that a forged classical signature walks around, a threshold policy that silently turns 2-of-2 into 2-of-3, removing the old signer before the new one is proven, losing the last admin rule, expiring rules.
- ML-DSA keys and signatures are large, so cost and transaction limits matter and are poorly understood.

A holder who adds a post-quantum signer and believes they are safe, while a bypass remains, is worse off than one who knows they are exposed.

## 2. Product

**Bulwark helps a Stellar account owner move to post-quantum authorization without ever locking themselves out, and tells them honestly whether they are actually protected.**

1. **Scanner**: explainable risk score for a G or C address.
2. **Bypass Auditor**: finds every authorization path that does not require ML-DSA in an OpenZeppelin smart account and proposes fixes.
3. **Guard Vault + migration**: a contract account whose code enforces canary-gated, timelocked tightening, plus a guided migration from a classic account.

## 3. Users

| Persona | Needs | How they use Bulwark |
|---|---|---|
| **Holder** (individual, G-address) | Understand exposure; a safe move; no jargon | Scan, then guided migration into a vault |
| **Treasury operator** (DAO/company, smart account) | Prove to stakeholders the ML-DSA signer actually gates actions; avoid lockout | Audit, apply fixes, tighten in phases |
| **Wallet/dapp developer** | Reference for ML-DSA account design, costs, formats | Read the contract, CLI, COSTS.md, audit rules |

## 4. Goals and non-goals

Goals (hackathon): working on testnet end to end; the Auditor and canary mechanism are real and demoable in under 3 minutes; honest docs; code another developer could build on.

Non-goals: mainnet launch, audited production vault, replacing wallets, post-quantum transaction envelopes (the network does not support it yet), social recovery, a price oracle product, supporting every smart-account framework (OpenZeppelin first; Crossmint is a stretch/roadmap).

## 5. Requirements

Priority: P0 must ship, P1 should ship, P2 stretch. Each has acceptance criteria that are testable (see `internal/TESTING.md`).

### Scanner
- **S1 (P0)** Given a G address, return `ScanResult` with score, band, factors (each with why and evidence), assets, caveats. *AC:* fixture accounts yield expected factor ids; every factor has non-empty `why`; caveats always present.
- **S2 (P0)** Flag clawback / auth-required assets and whether migration is feasible. *AC:* asset with clawback marked, warning shown.
- **S3 (P1)** Given a C address, classify account type and pass OZ accounts to the Auditor.
- **S4 (P2)** Estimated migration cost from simulation.

### Bypass Auditor
- **A1 (P0)** List rules, signers, policies, expiry for an OZ v0.8.0+ smart account. *AC:* matches on-chain state for fixture accounts.
- **A2 (P0)** Detect BYP-001 (rule without PQ), BYP-002 (threshold dilution), BYP-003 (last admin rule). *AC:* each has a deployed testnet fixture that triggers it and a clean fixture that does not.
- **A3 (P0)** `protected` is true only with zero bypass. *AC:* false-positive and false-negative tests.
- **A4 (P1)** BYP-004..007 and a prepared unsigned fix transaction per finding.
- **A5 (P1)** Rule graph UI with list-view alternative.

### Guard Vault
- **V1 (P0)** Hybrid verification: Ed25519 + ML-DSA-65 over the same payload. *AC:* on-chain tx with a Both proof; wrong key/payload/context rejected.
- **V2 (P0)** Canary: PQ-only no-op that unlocks tightening. *AC:* `begin_tighten` fails without a canary, succeeds after.
- **V3 (P0)** Timelock and lockout guard. *AC:* `finalize` fails early; `remove_signer` that would lock out fails; property tests pass.
- **V4 (P1)** Strict phase. **V5 (P2)** PqOnly phase (2+ PQ signers). **V6 (P2)** Per-token transfer limits.
- **V7 (P1)** `upgrade` keeps address and storage.

### Migration
- **M1 (P0)** Plan endpoint returns ordered, simulated, unsigned steps with plain-language descriptions. *AC:* following the plan on testnet from a fixture account ends in phase `CanaryOk` or `Hybrid`.
- **M2 (P0)** Seed generated and encrypted client-side; backup confirmation; seed never sent to the API.
- **M3 (P1)** Refuse or warn on blocked assets, open offers, sponsorships.

### Surfaces
- **U1 (P0)** Web: scan, audit view, migration wizard, phase tracker, per `docs/DESIGN.md`.
- **U2 (P0)** CLI parity (`scan`, `audit`, `plan`, `status`) as fallback demo.
- **U3 (P1)** Cost panel from measured numbers.

## 6. Success metrics (hackathon)

Mapped to the judging rubric (100 points):
- Working product (30): judges clone, run, and see real testnet txs. *Target:* clean-clone run works first try; contract IDs and 3+ tx hashes in README.
- Innovation (25): auditor + canary are novel next to signer-only projects. *Target:* the demo shows a bypass found and fixed.
- Market fit (25): clear persona and honest limits. *Target:* README states who and why in one screen.
- Code quality (20): tests, property tests, docs, clean modules. *Target:* CI green, invariants each mapped to a test.

## 7. Risks and assumptions

| Risk / assumption | Impact | Response |
|---|---|---|
| ML-DSA verify cost or tx size blocks hybrid proofs | V1 fails | Spike 1 first; ML-DSA-44; hash-only key storage |
| OZ rule views differ from assumptions | A1 slows | Spike 4; raw-storage fallback |
| Wallet cannot sign Soroban auth entries as needed | Browser demo blocked | CLI path; labelled in-browser classical key for demo |
| Interim-bridge framing seems weak once Stage 2 lands | Market fit | State it upfront; position Auditor and canary as lasting value |
| Time (14 days, holidays, two people) | Scope | `docs/PRD.md` cut order; feature freeze Dec 27 |
| Existing similar projects | Innovation | Differentiate on the safety layer, not the signer |

## 8. Open questions

- Full-key vs hash-only storage (decide from spike 1 numbers).
- Which wallet(s) can do the classical leg in-browser (spike 3).
- Do we support Crossmint v3 accounts in the Auditor, or roadmap only?


---

## Scope (the fence)

The scope fence for the hackathon. If it is not in "In", it needs the change process below.

### In (P0, must ship)

- Guard Vault: Ed25519 + ML-DSA-65 hybrid verification, phases Legacy -> PqAdded -> CanaryOk -> Hybrid, canary, timelock, lockout guard, upgrade. Deployed on testnet with contract IDs.
- Scanner for classic (G) accounts with explainable factors and caveats.
- Bypass Auditor for OpenZeppelin smart accounts: rules BYP-001, 002, 003, `protected` verdict.
- Migration planner and wizard for one classic account to a vault, plain-language steps.
- Web UI per `docs/DESIGN.md`: scan, audit, migrate, phase tracker.
- CLI with `scan`, `audit`, `plan`, `status`.
- Tests: policy property tests, contract integration tests, scanner/auditor table tests.
- Docs: everything in this repo; honest README status table; `internal/TESTING.md` with measured numbers.
- Demo video (about 3 minutes).

### Should (P1, if time)

BYP-004..007; fix-transaction generation per finding; Strict phase; scanner for C addresses; cost panel; asset edge-case handling.

### Stretch (P2)

PqOnly phase with 2+ PQ signers; per-token limits; exposure index across many accounts; Crossmint v3 auditing; ML-DSA-87 UI choice.

### Out (do not build)

Mainnet deployment; token, oracle or swap features; ZK/privacy features (the Noir verifier does not hide inputs yet; it would add risk without helping the quantum story); social recovery; new wallet product; mobile app; user accounts or a database; transaction relaying/signing on the backend; support for non-OZ smart-account frameworks at launch.

### Cut order if behind (first to go first)

1. Exposure index across accounts
2. Per-token limits
3. PqOnly phase
4. Strict phase
5. BYP-005..007 and fix-transaction generation (keep suggested fixes as text)
6. Graph rendering (keep the list view)
7. Scanner C-address support

**Never cut:** the Auditor (BYP-001..003), the canary mechanism, the honest README, on-chain evidence.

### Freeze dates

- **Contract interface:** not frozen (the Dec 22 freeze was dropped on Dec 23); changes need both owners.
- **Dec 27 evening:** feature freeze (moved from Dec 26). After this only bug fixes, docs, demo.
- **Dec 29 12:00:** submit. Deadline is 21:00 UTC+1 on the DoraHacks clock; the morning is buffer.

### Scope change process

1. Write the proposal in `internal/DECISIONS.md` (what, why, cost in hours, what it displaces).
2. Both owners agree in the daily sync or in the PR. No silent additions.
3. Anything added must remove something of equal size from "In" or "Should".


---

## Roadmap after the hackathon

Aligned with SDF's public plan: Stage 2 (PQ signers for classic accounts, Q1 2027 target), Stage 3 (readiness to retire Ed25519, Q2 2027 target; timing decided with the community).

### Near term (Jan-Feb 2027)
- Independent review of Guard Vault; fix findings.
- Auditor support for Crossmint v3 and custom `__check_auth` accounts.
- Publish `@bulwark/core` and the CLI under an available name.
- Mainnet read-only scanning; keep write flows on testnet until audited.

### When Stage 2 ships
- Add an in-place path for classic accounts (no address change, no fund movement) and retire the vault bridge for that use case.
- Scanner starts recognizing PQ signers on classic accounts; scoring updated.
- Keep the Auditor and canary pattern: both still apply to any signer rollout.

### Stage 3 readiness
- "Ed25519 retirement readiness" report per account: what breaks, what must be migrated, cost.
- Batch exposure view for treasuries and custodians.

### Ideas
Shared ML-DSA context-string convention proposal for the ecosystem; verifier allowlist registry; monitoring/alerts when a smart account's rules change.

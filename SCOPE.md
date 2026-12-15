# SCOPE

The scope fence for the hackathon. If it is not in "In", it needs the change process below.

## In (P0, must ship)

- Guard Vault: Ed25519 + ML-DSA-65 hybrid verification, phases Legacy -> PqAdded -> CanaryOk -> Hybrid, canary, timelock, lockout guard, upgrade. Deployed on testnet with contract IDs.
- Scanner for classic (G) accounts with explainable factors and caveats.
- Bypass Auditor for OpenZeppelin smart accounts: rules BYP-001, 002, 003, `protected` verdict.
- Migration planner and wizard for one classic account to a vault, plain-language steps.
- Web UI per `DESIGN.md`: scan, audit, migrate, phase tracker.
- CLI with `scan`, `audit`, `plan`, `status`.
- Tests: policy property tests, contract integration tests, scanner/auditor table tests.
- Docs: everything in this repo; honest README status table; `docs/COSTS.md` with measured numbers.
- Demo video (about 3 minutes).

## Should (P1, if time)

BYP-004..007; fix-transaction generation per finding; Strict phase; scanner for C addresses; cost panel; asset edge-case handling.

## Stretch (P2)

PqOnly phase with 2+ PQ signers; per-token limits; exposure index across many accounts; Crossmint v3 auditing; ML-DSA-87 UI choice.

## Out (do not build)

Mainnet deployment; token, oracle or swap features; ZK/privacy features (the Noir verifier does not hide inputs yet; it would add risk without helping the quantum story); social recovery; new wallet product; mobile app; user accounts or a database; transaction relaying/signing on the backend; support for non-OZ smart-account frameworks at launch.

## Cut order if behind (first to go first)

1. Exposure index across accounts
2. Per-token limits
3. PqOnly phase
4. Strict phase
5. BYP-005..007 and fix-transaction generation (keep suggested fixes as text)
6. Graph rendering (keep the list view)
7. Scanner C-address support

**Never cut:** the Auditor (BYP-001..003), the canary mechanism, the honest README, on-chain evidence.

## Freeze dates

- **Dec 22:** contract interface frozen (changes need both owners).
- **Dec 26 evening:** feature freeze. After this only bug fixes, docs, demo.
- **Dec 29 12:00:** submit. Deadline is 21:00 UTC+1 on the DoraHacks clock; the morning is buffer.

## Scope change process

1. Write the proposal in `DECISIONS.md` (what, why, cost in hours, what it displaces).
2. Both owners agree in the daily sync or in the PR. No silent additions.
3. Anything added must remove something of equal size from "In" or "Should".

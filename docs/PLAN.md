# Plan, spikes and status

Today is Dec 15 (Day 2 of 16). Deadline: Dec 29, 21:00 UTC+1. Target submit: Dec 29, 12:00. Feature freeze: Dec 27 evening (moved from Dec 26). Owners: **BE** (backend owner), **FE** (John), **SH** (shared).

Ticket ids are used in branch names and commits (`feat/BE-05-...`). Track state in `docs/PLAN.md` and GitHub issues.

## Phase 0: Setup and spikes (Dec 15-16)

| ID | Task | Owner | Depends | Done when |
|---|---|---|---|---|
| SH-01 | Repo on GitHub (public), `main` branch, John invited, CI green on empty tests | BE | | Both can push PRs |
| SH-02 | Install Stellar skill + MCP, toolchains (see `CLAUDE.md`) | both | | `stellar --version` 30.x, `cargo build` works |
| BE-01 | Spike 1: ML-DSA-65 verify in own contract on testnet; record CPU/size | BE | SH-02 | Result in `docs/PLAN.md`, `internal/TESTING.md` started |
| BE-02 | Spike 4: OZ v0.8.0 views for rules/signers | BE | SH-02 | Listed rules for a deployed OZ account |
| BE-03 | Spike 5/6: ledger timing, RPC vs Horizon for scanner | BE | | Decisions in `internal/DECISIONS.md` |
| FE-01 | Spike 3: what the wallet's `signAuthEntry` signs | FE | SH-02 | Result in `docs/PLAN.md` |
| FE-02 | App shell (Vite + React), tokens wired, theme toggle, Testnet badge | FE | | Page renders per docs/DESIGN.md |
| BE-04 | Fixture API running (`npm run dev:api`) | BE | | John fetches `/scan/:addr` |

Gate: if spike 1 fails after a day, switch to the fallback in `docs/PLAN.md` and record an ADR.

## Phase 1: Core vault and scanner (Dec 16-19)

| ID | Task | Owner | Depends |
|---|---|---|---|
| BE-05 | Compile skeleton, fix `VERIFY` items, hybrid proof test passing | BE | BE-01 |
| BE-06 | Contract integration tests (checklist in `test.rs`) | BE | BE-05 |
| BE-07 | Deploy to testnet; contract IDs into README and `.env` | BE | BE-06 |
| BE-08 | Scanner: classic-account factors per `internal/SCANNER_AND_AUDITOR.md`, table tests | BE | BE-03 |
| BE-09 | `GET /scan/:addr` real | BE | BE-08 |
| FE-03 | Scan screen: input, score dial, factor rows, caveats, states | FE | BE-04 |
| FE-04 | Wallet connect (Stellar Wallets Kit) | FE | FE-02 |

## Phase 2: Auditor, client signing, migration (Dec 18-23)

| ID | Task | Owner | Depends |
|---|---|---|---|
| BE-10 | Deploy OZ fixture accounts on testnet: clean, BYP-001, BYP-002, BYP-003 | BE | BE-02 |
| BE-11 | Auditor core (A1, A2, A3) + tests | BE | BE-10 |
| BE-12 | `GET /audit/:id` real | BE | BE-11 |
| BE-13 | Migration planner + `POST /migrate/plan` | BE | BE-07 |
| BE-14 | `GET /vault/:id/status` real | BE | BE-07 |
| BE-15 | CLI: scan, audit, plan, status | BE | BE-09,12,13,14 |
| SH-03 | Browser ML-DSA keygen/sign module (`@noble/post-quantum`, Web Worker), shared by web and CLI | BE+FE | BE-01 |
| FE-05 | Audit view: rule list, graph, finding drawer | FE | BE-04 |
| FE-06 | Migration wizard + seed backup screen | FE | SH-03 |
| FE-07 | Phase tracker | FE | BE-14 |
| Dec 22 | Contract interface freeze: **dropped** (Dec 23); contract changes still agreed by both | both | |

## Phase 3: Integration (Dec 23-26)

| ID | Task | Owner |
|---|---|---|
| SH-04 | Full flow on testnet: scan -> migrate -> canary -> hybrid; record tx hashes | both |
| BE-16 | P1 items by priority from `docs/PRD.md` (BYP-004+, fix txs, Strict) | BE |
| FE-08 | Real API integration, all states, a11y pass, mobile check at 390px | FE |
| FE-09 | Cost panel from `internal/TESTING.md` | FE |
| BE-17 | Fill `internal/TESTING.md` with measured numbers | BE |
| **Dec 27 eve** | **Feature freeze** | both |

## Phase 4: Harden and ship (Dec 27-29)

| ID | Task | Owner |
|---|---|---|
| SH-05 | Clean-clone run test on a fresh machine/VM from README only | both |
| SH-06 | Security pass using `SECURITY.md` checklist; remove debug/secrets | BE |
| SH-07 | Record demo video per `internal/SUBMISSION.md`; pre-record timelock wait | FE+BE |
| SH-08 | README final: status table, IDs, tx hashes, limits | BE |
| SH-09 | Submit on DoraHacks (BUIDL), verify repo link works logged out | BE |
| SH-10 | Payee prep: ID, Stellar address, tax form; written split agreement with John | BE |

## Daily rhythm

Daily 15-minute sync (async text is fine): yesterday, today, blockers, interface changes. Update `docs/PLAN.md`. Merge to `main` at least daily so `main` always runs.

## Risk triggers

If by end of **Dec 18** hybrid verification is not passing on testnet, cut to ML-DSA-44 or hash-only keys and drop Strict. If by **Dec 22** the Auditor has no real fixture account, narrow to BYP-001 and BYP-003. If by **Dec 25** the web flow is unstable, make the CLI the primary demo and keep the UI to scan + audit.


---

## Day-1 spikes

Do these before building anything on top. Record results here (numbers, links, decisions). If a spike fails, see the fallback.

| # | Spike | Owner | Pass criteria | Fallback |
|---|---|---|---|---|
| 1 | ML-DSA-65 verify inside our own contract on testnet (start from soroban-examples `ml_dsa_account`, Apache-2.0, credit it) | Backend | Valid sig accepted, bad sig rejected on testnet; CPU and tx size recorded for a Both proof | Try ML-DSA-44; hash-only key storage; reduce proof size |
| 2 | Browser sign of an auth entry with `@noble/post-quantum` via `authorizeEntry` | Backend + John | Signed entry verifies on chain; time per signature measured | Move signing to CLI/Web Worker; ML-DSA-44 |
| 3 | What does the wallet's `signAuthEntry` sign (Ed25519 leg of the hybrid proof)? | John | We can produce an Ed25519 sig over the same `signature_payload` | Classical leg signed by an in-browser key for the demo (label it); CLI path |
| 4 | OZ v0.8.0 views for reading context rules and signers | Backend | We can list rules, signers, policies, expiry for a deployed OZ smart account | Read raw storage via RPC; say so in the result |
| 5 | Ledger timing and TTL constants | Backend | Set `timelock_ledgers` for demo and TTL constants from real numbers | n/a |
| 6 | RPC data available for scanner (signers, thresholds, flags) | Backend | Can fetch a classic account's signers/flags without Horizon, or accept Horizon | Use Horizon, note EOL risk |

Also: confirm exact function names with the Stellar docs MCP / Skills, and ask in the Stellar Hacks Telegram whether anyone has working ML-DSA examples with hybrid proofs.

### Results log

(append below as you go)


---

## Status log (update daily, newest first)

Update once a day each. Newest on top. Keep it factual: done, next, blockers, interface changes, risks.

### Template

```
### YYYY-MM-DD <BE|FE>
Done:
Next:
Blockers:
Interface changes (types.ts/API/contract):
Risks / scope notes:
```

### Log

#### 2026-12-23 BE (5)
Done: scanner fixtures on testnet; fixed scoring when one key meets the payment (medium) threshold.
Next: one-command demo, demo script and submission.
Interface changes: none (one factor title reworded).
For FE: ReadinessScanner still says the API returns fixture data; it is live.

#### 2026-12-23 BE (4)
Done: `bulwark keygen` and `bulwark migrate`, checked on testnet.
Next: hygiene pass and submission material.
Interface changes: none.

#### 2026-12-23 BE (3)
Done: client signing and plan executor (SH-03); full migration to Strict on testnet; one-signature transfers rejected in enforcing simulation.
Next: `bulwark migrate` command; John's web signing can use `signAuth`.
Interface changes: none (new exports only).

#### 2026-12-23 BE (2)
Done: migration planner (BE-13), `POST /migrate/plan`, `bulwark plan`; deploy step run on testnet.
Next: client signing for vault steps (SH-03), then a full migration on testnet.
Interface changes (additive): `MigrationStep` gained `done`, `asset`; `MigrationPlan` gained `blockers`, `network`, `target`, `scannedAtLedger`.
Risks / scope notes: Hybrid leaves transfers on Ed25519 only, so the plan targets Strict by default.

#### 2026-12-23 BE
Done: CLI `scan`, `audit`, `status` with tests, checked against testnet (BE-15).
Next: migration planner + `POST /migrate/plan` and `bulwark plan`.
Blockers: none.
Interface changes: none. The Dec 22 contract interface freeze is dropped; we build until the Dec 26 feature freeze.

#### 2026-12-22 BE
Done: Auditor wired to the chain and run against the 4 live fixtures (`npm run audit:testnet`); real `GET /audit/:id`, `GET /vault/:id/status`, `GET /scan/:id` (no endpoint returns a fixture any more); vault `signer_ids()` view and vault-2 redeployed with the hybrid demo re-run (docs/EVIDENCE.md regenerated); classic-account scanner (Horizon); API retries dropped connections; CI green.
Next: CLI (scan/audit/status/plan), migration planner + `POST /migrate/plan`, browser ML-DSA helper (SH-03), classic scanner fixtures.
Blockers: none.
Interface changes (additive): `AuditResult` gained `caveats` and `scannedAtLedger`; `VaultStatus` gained `scannedAtLedger`; API error codes BAD_ADDRESS, UNSUPPORTED_NETWORK, UNSUPPORTED_ADDRESS, NOT_A_VAULT, ACCOUNT_NOT_FOUND, RPC_UNAVAILABLE. Contract: new view `signer_ids()` (interface freeze is today).
For John: set `VITE_API_BASE_URL` to a running API (`npm run dev:api`, port 8787); show `caveats` next to the score and verdict; phase tracker data comes from `/vault/:id/status`.
Risks / scope notes: a lone single-key account scores 35 ("low"); scanner is live-checked on one account only.

#### 2026-12-15 BE
Done: repo initialised; project docs written; scaffold (contract skeleton, shared types, fixture API) in place.
Next: SH-01 (GitHub repo + John invited), spikes BE-01/02/03, fixture API for John.
Blockers: none.
Interface changes: initial `types.ts` and `docs/API.md` published.
Risks: day 1 slipped; spikes compressed into today and tomorrow.

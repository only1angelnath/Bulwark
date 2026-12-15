# IMPLEMENTATION PLAN

Today is Dec 15 (Day 2 of 16). Deadline: Dec 29, 21:00 UTC+1. Target submit: Dec 29, 12:00. Feature freeze: Dec 26 evening. Owners: **BE** (backend owner), **FE** (John), **SH** (shared).

Ticket ids are used in branch names and commits (`feat/BE-05-...`). Track state in `STATUS.md` and GitHub issues.

## Phase 0: Setup and spikes (Dec 15-16)

| ID | Task | Owner | Depends | Done when |
|---|---|---|---|---|
| SH-01 | Repo on GitHub (public), `main` branch, John invited, CI green on empty tests | BE | | Both can push PRs |
| SH-02 | Install Stellar skill + MCP, toolchains (see `CLAUDE.md`) | both | | `stellar --version` 30.x, `cargo build` works |
| BE-01 | Spike 1: ML-DSA-65 verify in own contract on testnet; record CPU/size | BE | SH-02 | Result in `docs/SPIKES.md`, `docs/COSTS.md` started |
| BE-02 | Spike 4: OZ v0.8.0 views for rules/signers | BE | SH-02 | Listed rules for a deployed OZ account |
| BE-03 | Spike 5/6: ledger timing, RPC vs Horizon for scanner | BE | | Decisions in `DECISIONS.md` |
| FE-01 | Spike 3: what the wallet's `signAuthEntry` signs | FE | SH-02 | Result in `docs/SPIKES.md` |
| FE-02 | App shell (Vite + React), tokens wired, theme toggle, Testnet badge | FE | | Page renders per DESIGN.md |
| BE-04 | Fixture API running (`npm run dev:api`) | BE | | John fetches `/scan/:addr` |

Gate: if spike 1 fails after a day, switch to the fallback in `docs/SPIKES.md` and record an ADR.

## Phase 1: Core vault and scanner (Dec 16-19)

| ID | Task | Owner | Depends |
|---|---|---|---|
| BE-05 | Compile skeleton, fix `VERIFY` items, hybrid proof test passing | BE | BE-01 |
| BE-06 | Contract integration tests (checklist in `test.rs`) | BE | BE-05 |
| BE-07 | Deploy to testnet; contract IDs into README and `.env` | BE | BE-06 |
| BE-08 | Scanner: classic-account factors per `docs/SCORING.md`, table tests | BE | BE-03 |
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
| Dec 22 | **Contract interface freeze** | both | |

## Phase 3: Integration (Dec 23-26)

| ID | Task | Owner |
|---|---|---|
| SH-04 | Full flow on testnet: scan -> migrate -> canary -> hybrid; record tx hashes | both |
| BE-16 | P1 items by priority from `SCOPE.md` (BYP-004+, fix txs, Strict) | BE |
| FE-08 | Real API integration, all states, a11y pass, mobile check at 390px | FE |
| FE-09 | Cost panel from `docs/COSTS.md` | FE |
| BE-17 | Fill `docs/COSTS.md` with measured numbers | BE |
| **Dec 26 eve** | **Feature freeze** | both |

## Phase 4: Harden and ship (Dec 27-29)

| ID | Task | Owner |
|---|---|---|
| SH-05 | Clean-clone run test on a fresh machine/VM from README only | both |
| SH-06 | Security pass using `SECURITY.md` checklist; remove debug/secrets | BE |
| SH-07 | Record demo video per `docs/DEMO_SCRIPT.md`; pre-record timelock wait | FE+BE |
| SH-08 | README final: status table, IDs, tx hashes, limits | BE |
| SH-09 | Submit on DoraHacks (BUIDL), verify repo link works logged out | BE |
| SH-10 | Payee prep: ID, Stellar address, tax form; written split agreement with John | BE |

## Daily rhythm

Daily 15-minute sync (async text is fine): yesterday, today, blockers, interface changes. Update `STATUS.md`. Merge to `main` at least daily so `main` always runs.

## Risk triggers

If by end of **Dec 18** hybrid verification is not passing on testnet, cut to ML-DSA-44 or hash-only keys and drop Strict. If by **Dec 22** the Auditor has no real fixture account, narrow to BYP-001 and BYP-003. If by **Dec 25** the web flow is unstable, make the CLI the primary demo and keep the UI to scan + audit.

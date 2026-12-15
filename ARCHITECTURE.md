# Architecture

```
            +-----------------------------+
            |  apps/web (John)            |
            |  wallet connect, UI,        |
            |  browser ML-DSA keygen+sign |
            +--------------+--------------+
                           | HTTP (types from @bulwark/core)
            +--------------v--------------+
            |  packages/api (thin)        |
            +--------------+--------------+
                           |
            +--------------v--------------+        +------------------+
            |  packages/core              |<------>| Stellar RPC      |
            |  scanner | auditor | planner|        | (testnet)        |
            +--------------+--------------+        +------------------+
                           |
                 builds unsigned XDR
                           |
            +--------------v--------------+
            | contracts/guard-vault       |
            | __check_auth, phases,       |
            | canary, timelock            |
            +-----------------------------+
packages/cli reuses packages/core (and is the fallback demo)
```

## Principles

1. **The seed never leaves the browser/CLI.** The API builds unsigned transactions and reads chain state. It never signs, never sees keys.
2. **Safety lives on chain.** Anything that prevents lockout (canary, timelock, satisfiability check) is in the contract. Off-chain code only advises.
3. **Core is a library.** Scanner, auditor and planner are pure functions over RPC data, shared by API, CLI and tests.
4. **Explain everything.** Every score point and every finding carries a reason and evidence.

## Data sources

- Classic accounts: signers, thresholds, balances, flags, via Stellar RPC / Horizon-compatible endpoints. (Horizon is nearing end of life; prefer RPC where it can answer. Confirm what the RPC provider supports on Day 1.)
- Smart accounts: contract storage and view functions via RPC simulation. Auditor needs the OpenZeppelin v0.8.0 view functions for context rules (spike 4).

## Key technical risks

| Risk | Mitigation |
|---|---|
| ML-DSA verify cost or tx size too high | Spike 1 on Day 1; fall back to hash-only key storage |
| Browser ML-DSA signing speed | Spike 2; Web Worker; use ML-DSA-65 default |
| Wallet `signAuthEntry` semantics | Spike 3; CLI path as fallback |
| OZ rule views not as expected | Spike 4; Auditor can degrade to reading raw storage |
| Pre-existing demos cover signers | Differentiate on auditor + canary, not on signing |

## Module boundaries

| Module | Owns | Must not |
|---|---|---|
| `contracts/guard-vault` | Authorization rules, phases, lockout guard | Know about HTTP, UI, prices |
| `packages/core` | Scanner, auditor, planner, shared types, ML-DSA client helpers | Hold keys, call the browser |
| `packages/api` | HTTP wiring, caching, error mapping | Contain business logic, sign anything |
| `packages/cli` | Terminal UX over core | Duplicate core logic |
| `apps/web` | UI, wallet connect, in-browser signing | Invent data shapes not in `types.ts` |

Dependency direction: `web -> core`, `api -> core`, `cli -> core`, `core -> (stellar-sdk, noble)`. Never the reverse. The contract is a separate Rust workspace; TS talks to it only through generated/hand-written clients in `core`.

## Key flows

**Scan:** web -> `GET /scan/:addr` -> core fetches account/contract state via RPC -> factors -> `ScanResult`.

**Audit:** web -> `GET /audit/:id` -> core simulates OZ view calls -> rule graph -> findings -> `AuditResult`.

**Migrate:** web -> `POST /migrate/plan` -> core builds + simulates unsigned XDR steps -> web guides the user, signing locally (wallet for Ed25519, in-browser/CLI for ML-DSA) -> web submits via RPC.

**Authorize (on chain):** transaction -> host calls `__check_auth(payload, Proof, contexts)` -> classify -> strongest requirement -> verify required signatures -> allow or trap.

## Environments

Testnet only for the hackathon. Config via `.env` (see `.env.example`). Mainnet is out of scope and the UI shows a warning if pointed there.

## Tech choices (see `DECISIONS.md` for why)

Rust/soroban-sdk 30 contract; TypeScript core with `@stellar/stellar-sdk` 17.4.0; Hono API; React + Vite web; `@noble/post-quantum` for ML-DSA signing; vitest and cargo test + proptest.

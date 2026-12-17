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

## Tech choices (see `internal/DECISIONS.md` for why)

Rust/soroban-sdk 30 contract; TypeScript core with `@stellar/stellar-sdk` 17.4.0; Hono API; React + Vite web; `@noble/post-quantum` for ML-DSA signing; vitest and cargo test + proptest.


---

## Migration design: classic account to Guard Vault

Goal: move holdings into a contract account that can require ML-DSA, without ever risking lockout. This is an interim bridge until SDF's classic-account PQ signers (Stage 2) exist; after that, upgrading a G account in place will likely be preferable. Say so in the UI.

### Plan (backend `POST /migrate/plan`)

0. Preflight: scan the account, check assets, fund reserve estimate. Refuse (with reasons) if a held asset has flags that make a SAC transfer impossible or unsafe; warn on clawback.
1. `deploy-vault`: deploy Guard Vault with the user's Ed25519 key (signed by wallet).
2. `transfer-asset` (one per asset): SAC `transfer` from the G account to the vault, leaving the base reserve behind. Each step simulated.
3. `add-pq-signer`: `add_signer(MlDsa65, pk)`, authorized by the vault's classical signer.
4. `record-canary`: ML-DSA-only call. If it lands, the PQ path works end to end.
5. `begin-tighten(Hybrid)`: authorized under current policy; starts timelock.
6. `finalize-tighten`: after the timelock. Vault now requires both signatures for sensitive actions.
7. Optional later: `Strict`, then `PqOnly` (needs 2 PQ signers).

Never remove the classical signer in the same transaction that adds the PQ signer. The contract also forbids removals that would lock the account.

### Client responsibilities (browser or CLI)

- Generate ML-DSA-65 seed locally, encrypt with a passphrase, force a backup confirmation before step 3.
- Sign auth entries with `authorizeEntry`, using the context string `bulwark/v1`.
- Show each step's signer lane and estimated fee before signing.

### Edge cases to handle or reject clearly

Held assets with clawback or auth-required flags; trustlines to unknown issuers; accounts with open offers or sponsorships (reject with explanation); insufficient XLM for fees and rent; wallet cannot sign Soroban auth entries (use CLI path).

### Demo account setup

Pre-create testnet accounts: simple single-key, one with a clawback asset, one OZ smart account with a bypass. Script in `scripts/`.


---

## Glossary

| Term | Meaning |
|---|---|
| **ML-DSA** | NIST-standardized (FIPS 204) post-quantum signature scheme. Parameter sets 44, 65, 87. |
| **Protocol 30 "Bell"** | Stellar upgrade (Nov 2026) adding ML-DSA verification host functions for contracts. |
| **CAP-87** | The Core Advancement Proposal behind ML-DSA verification. |
| **Contract account** | A Soroban contract that implements `__check_auth`; its address is a `C...` address. |
| **`__check_auth`** | Function the host calls to authorize a contract account; gets payload, signature(s), contexts. |
| **Signature payload** | 32-byte hash of the authorization entry preimage that signers sign. |
| **Auth context** | One authorized invocation (contract, function, args) within an entry. |
| **Classical (signer/lane)** | Ed25519, secp256r1/passkey: vulnerable to a sufficiently powerful quantum computer. |
| **PQ (signer/lane)** | Post-quantum, here ML-DSA. |
| **Hybrid** | Requiring both a classical and a PQ signature over the same payload. |
| **Both / Classical / PqOnly** | The three authorization requirements (`Req`). |
| **Phase** | Vault state: Legacy, PqAdded, CanaryOk, Hybrid, Strict, PqOnly. Only moves forward. |
| **Canary** | A PQ-only no-op action that, once it lands on chain, proves the whole ML-DSA path works. |
| **Tightening** | Moving to a stricter phase, after a canary and a timelock. |
| **Timelock** | Ledger delay between `begin_tighten` and `finalize_tighten`. |
| **Lockout guard** | On-chain check that refuses changes that would leave the account unable to authorize anything. |
| **Bypass** | An authorization path that does not require ML-DSA when the owner believes it does. |
| **Context rule** | In OpenZeppelin smart accounts: which signers/policies authorize which actions. |
| **External signer** | OZ signer type `(verifier contract, key data)`; ML-DSA signers use this. |
| **Verifier** | Contract that checks an External signer's signature. |
| **Stage 1/2/3** | SDF's quantum plan: ML-DSA in contracts (live), PQ signers for classic accounts (Q1 2027 target), readiness to retire Ed25519 (Q2 2027 target). |
| **SAC** | Stellar Asset Contract: contract interface for classic assets. |
| **Clawback / auth-required** | Issuer-controlled asset flags that affect whether an asset can be safely moved. |
| **Trustline** | A classic account's opt-in to hold an asset. |
| **XDR** | Stellar's binary serialization format for transactions and ledger data. |
| **TTL / state archival** | Soroban storage entries expire unless extended; archived entries need restoring. |
| **RPC** | Stellar RPC node API used to simulate and submit transactions. |
| **BUIDL** | DoraHacks term for a hackathon project submission. |

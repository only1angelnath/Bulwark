# Bulwark

> **No terminal needed:** open Dashboard, then Protect account, to move Testnet funds into a vault with your wallet and to send them back out.

**Live demo (testnet):** https://bulwark-pq.vercel.app

> **Don't just add a post-quantum key. Prove it protects you.**

Quantum-readiness checks and a lockout-proof vault for Stellar. Built for [Stellar Hacks: Full Orbit](https://dorahacks.io) (Dec 14-29, 2026). All code in this repository was written during the submission period.

## The problem

Stellar Protocol 30 lets contracts verify ML-DSA (post-quantum) signatures. Many projects are building ML-DSA *signers*. But adding a signer does not protect an account if another path still authorizes actions without it, and a mistake while migrating can lock you out forever. The Stellar docs list these traps; nothing checks for them.

## What Bulwark does

| | |
|---|---|
| **Scanner** | Paste a G address (contract accounts are checked by the Auditor). Get an explainable quantum-risk score: signers, thresholds, assets held (clawback / auth-required flags), migration feasibility. |
| **Bypass Auditor** | Reads an OpenZeppelin smart account's rules and flags every path that authorizes an action *without* an ML-DSA signature, plus threshold dilution and last-admin-rule traps, with suggested fixes. |
| **Guard Vault** | A contract account that requires an ML-DSA-only **canary** to succeed on chain, then a timelock, before it will tighten. The contract itself refuses any change that would lock you out. |
| **Migration** | A guided, simulated, step-by-step move from a classic account into a vault. Your ML-DSA seed never leaves your device. |

**Who it is for:** holders and treasuries preparing for Stellar's post-quantum roadmap, and developers who want a reference for safe ML-DSA account design and its real costs.

## Honest status

Updated only with what is verified. Anything not "Working on testnet" is not claimed. Details and transaction links: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

| Component | Status | Evidence |
|---|---|---|
| Guard Vault contract | Working on testnet | [CAZEAHXX…](https://lab.stellar.org/r/testnet/contract/CAZEAHXXLJHEAM2JK5MNPUIW4ZNPBZF64LUY2YOXK7FSMMEKCSAEXCJZ) |
| Hybrid verify (Ed25519 + ML-DSA-65) | Working on testnet | [`54f738da3f…`](https://stellar.expert/explorer/testnet/tx/54f738da3f1101d6e91a598e6e518de59ee448079488c5e58cd76410d1046291) |
| Canary + timelock flow | Working on testnet | canary [`26586e0d8f…`](https://stellar.expert/explorer/testnet/tx/26586e0d8f189f4f3ccf6604b77e32f1d7978d72aaa660e26f9bb2e3c04e75ea), finalize [`d4ce0e85db…`](https://stellar.expert/explorer/testnet/tx/d4ce0e85dbf412dec95d29f7f033355c999911ad8a50d765fac0017b03197ad5) |
| Classical-only and forged-PQ calls refused | Verified in enforcing simulation (not on-chain txs) | `docs/EVIDENCE.md`, unit tests |
| Lockout guard | Unit tests only | `cargo test -p guard-vault` |
| Scanner | Working for classic (G) accounts on testnet (unit-tested; 7 testnet fixture accounts) | `scripts/scanner-fixtures.ts`, `deployments/testnet-scanner.json` |
| HTTP API | `/audit`, `/scan` and `/vault/:id/status` live on testnet | `packages/api` |
| Bypass Auditor | Working on testnet (4 fixture accounts, read-only) | `deployments/testnet-audit.json`, `npm run audit:testnet` |
| Migration planner | Plans from chain state, builds the next unsigned step; full migration to Strict run on testnet, one-signature transfers rejected in simulation | `scripts/migrate-full.ts`, `deployments/testnet-migration.json` |
| Web UI | Live on testnet: scan, audit, move funds into a vault and send from it | https://bulwark-pq.vercel.app |
| CLI | `scan`, `audit`, `status`, `plan`, `keygen`, `migrate` on testnet | `packages/cli`, `npm run bulwark -- --help` |

## Limits (please read)

- Only the account's own authorization becomes post-quantum. A transaction's source account and fee payer still sign with Ed25519 until SDF ships post-quantum signers for classic accounts (Stage 2, target Q1 2027). For classic accounts, the vault is an interim bridge; the Auditor and canary approach stay useful afterwards.
- In the `Hybrid` phase, signer changes and upgrades need both signatures, but a token transfer still needs only Ed25519. Funds are protected from `Strict` on, so the migration plan ends there by default.
- Bulwark cannot help if an account key is already compromised.
- The Auditor's fix transaction is unsigned. Bulwark never signs or sends it, and signing and submitting the one built in the web app has not been tested.
- `npm audit` reports 4 moderate advisories, from `axios` (via `@stellar/stellar-sdk`) and `semver` (via `@stellar/freighter-api`).
- Testnet only. Unaudited. Community ML-DSA verifiers and smart-account kits are unaudited too.
- Scores are risk indicators, not predictions of when quantum attacks arrive. We never claim "quantum-proof".

## Quick start

Prerequisites: Node >= 22.12, Rust with the `wasm32v1-none` target, Stellar CLI 30.x.

```bash
cp .env.example .env
npm install
npm run bulwark -- --help   # CLI: scan, audit, status, plan, keygen, migrate (testnet; only `migrate --yes` signs)
npm run bulwark -- audit CBYW572RD2FKDPBV5I24IT25X4JOS6TDLRUN5NCYVCYQFFZ4XMXLCH6W   # a bypass, found (exit code 1)
npm run bulwark -- keygen ~/bulwark-demo     # funded testnet account and keys
npm run bulwark -- migrate ~/bulwark-demo    # show the plan; add --yes to run it
npm run dev:api        # API on :8787 (live testnet reads)
npm run dev:web        # web app
cargo test -p guard-vault
```

> `npm run demo` starts the API and web app together; Ctrl+C stops both.

## Deployed on testnet

> **Security fix, Dec 25:** a `record_canary` call could cover other calls with the ML-DSA signature alone. New vaults use the fixed code (`f66153f1323a7c3b2e2a5b3d41e64d6cc9dd365a1ea6ab973d04244d2d8c0d7e`). The contract and runs listed here use the earlier code.

| Item | ID / hash |
|---|---|
| Guard Vault contract | [`CAZEAHXXLJHEAM2JK5MNPUIW4ZNPBZF64LUY2YOXK7FSMMEKCSAEXCJZ`](https://lab.stellar.org/r/testnet/contract/CAZEAHXXLJHEAM2JK5MNPUIW4ZNPBZF64LUY2YOXK7FSMMEKCSAEXCJZ) |
| Wasm sha256 | `82f64890a306a2af35e1460c09307629ee3957fd4ac46fe9e0dd90ff3f98faa1` |
| Canary tx (ML-DSA alone) | [`26586e0d8f…`](https://stellar.expert/explorer/testnet/tx/26586e0d8f189f4f3ccf6604b77e32f1d7978d72aaa660e26f9bb2e3c04e75ea) |
| Finalize to Hybrid tx | [`d4ce0e85db…`](https://stellar.expert/explorer/testnet/tx/d4ce0e85dbf412dec95d29f7f033355c999911ad8a50d765fac0017b03197ad5) |
| Hybrid-signed tx (both signatures) | [`54f738da3f…`](https://stellar.expert/explorer/testnet/tx/54f738da3f1101d6e91a598e6e518de59ee448079488c5e58cd76410d1046291) |

## Repository map

```
contracts/guard-vault/   Soroban contract (Rust)
packages/core/           scanner, auditor, planner, shared types
packages/api/            HTTP API (never signs, never sees seeds)
packages/cli/            `bulwark` CLI (also the fallback demo)
apps/web/                frontend
docs/                    technical specs, costs, fixtures, demo script
```

## Documentation

Root: `CLAUDE.md` / `AGENTS.md` (AI assistants and judges), `CONTRIBUTING.md` (how we work), `SECURITY.md`, `NOTICE.md`.

| In `docs/` | What it covers |
|---|---|
| `PRD.md` | Problem, users, requirements, scope and cut order, roadmap |
| `ARCHITECTURE.md` | System design, module boundaries, migration design, glossary |
| `API.md` | HTTP API and the shared types contract with the frontend |
| `DESIGN.md` | UI system, tokens, components, branding and voice |
| `PLAN.md` | Tickets and timeline, day-1 spikes, daily status log |

## Team

Backend and contracts: Angelnath ([@only1angelnath](https://github.com/only1angelnath), payee). Frontend: John. 

## Attribution and license

See `NOTICE.md`. License: TBD (choose before submission; Apache-2.0 is compatible with the examples we reference).

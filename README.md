# Bulwark

> **Don't just add a post-quantum key. Prove it protects you.**

Quantum-readiness checks and a lockout-proof vault for Stellar. Built for [Stellar Hacks: Full Orbit](https://dorahacks.io) (Dec 14-29, 2026). All code in this repository was written during the submission period.

## The problem

Stellar Protocol 30 lets contracts verify ML-DSA (post-quantum) signatures. Many projects are building ML-DSA *signers*. But adding a signer does not protect an account if another path still authorizes actions without it, and a mistake while migrating can lock you out forever. The Stellar docs list these traps; nothing checks for them.

## What Bulwark does

| | |
|---|---|
| **Scanner** | Paste a G or C address. Get an explainable quantum-risk score: signers, thresholds, assets held (clawback / auth-required flags), migration feasibility. |
| **Bypass Auditor** | Reads an OpenZeppelin smart account's rules and flags every path that authorizes an action *without* an ML-DSA signature, plus threshold dilution and last-admin-rule traps, with suggested fixes. |
| **Guard Vault** | A contract account that requires an ML-DSA-only **canary** to succeed on chain, then a timelock, before it will tighten. The contract itself refuses any change that would lock you out. |
| **Migration** | A guided, simulated, step-by-step move from a classic account into a vault. Your ML-DSA seed never leaves your browser. |

**Who it is for:** holders and treasuries preparing for Stellar's post-quantum roadmap, and developers who want a reference for safe ML-DSA account design and its real costs.

## Honest status

Updated only with what is verified. Anything not "Working on testnet" is not claimed. Details and transaction links: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

| Component | Status | Evidence |
|---|---|---|
| Guard Vault contract | Working on testnet | [CCUKLKKT…](https://lab.stellar.org/r/testnet/contract/CCUKLKKTCQFFIO2MBVUSD6QLENKMAOGVLV4I2M7BBRDOYMCHBMZFP2MQ) |
| Hybrid verify (Ed25519 + ML-DSA-65) | Working on testnet | [`3b59f67a51…`](https://stellar.expert/explorer/testnet/tx/3b59f67a51c98800a1a9f55a7b41a2e3531c62889181aa5f4dd62d0b7e0132c5) |
| Canary + timelock flow | Working on testnet | canary [`74c6515c4c…`](https://stellar.expert/explorer/testnet/tx/74c6515c4c38fa86be8f31e5dd20fb9979276fbe411902b9e3d3a8fb0c9b8acb), finalize [`f73a136776…`](https://stellar.expert/explorer/testnet/tx/f73a1367765ffbd2b878637a55c2205bb107d305bb23ba385276393ec8e82c1d) |
| Classical-only and forged-PQ calls refused | Verified in enforcing simulation (not on-chain txs) | `docs/EVIDENCE.md`, unit tests |
| Lockout guard | Unit tests only | `cargo test -p guard-vault` |
| Scanner | Fixture responses only | n/a |
| Bypass Auditor | Not started | n/a |
| Migration planner | Not started | n/a |
| Web UI | Not started | n/a |
| CLI | Stub | n/a |

## Limits (please read)

- Only the account's own authorization becomes post-quantum. A transaction's source account and fee payer still sign with Ed25519 until SDF ships post-quantum signers for classic accounts (Stage 2, target Q1 2027). For classic accounts, the vault is an interim bridge; the Auditor and canary approach stay useful afterwards.
- Bulwark cannot help if an account key is already compromised.
- Testnet only. Unaudited. Community ML-DSA verifiers and smart-account kits are unaudited too.
- Scores are risk indicators, not predictions of when quantum attacks arrive. We never claim "quantum-proof".

## Quick start

Prerequisites: Node >= 22.12, Rust with the `wasm32v1-none` target, Stellar CLI 30.x.

```bash
cp .env.example .env
npm install
npm run dev:api        # API on :8787 (fixture mode until real handlers land)
npm run dev:web        # web app
cargo test -p guard-vault
```

> `npm run demo` will start everything with one command; it is a stub until the web app lands.

## Deployed on testnet

| Item | ID / hash |
|---|---|
| Guard Vault contract | [`CCUKLKKTCQFFIO2MBVUSD6QLENKMAOGVLV4I2M7BBRDOYMCHBMZFP2MQ`](https://lab.stellar.org/r/testnet/contract/CCUKLKKTCQFFIO2MBVUSD6QLENKMAOGVLV4I2M7BBRDOYMCHBMZFP2MQ) |
| Wasm sha256 | `0ef993a5a6ec8d6e64f2e67950a75d6ffd5c495bddb6e71586bfad1f154afafa` |
| Canary tx (ML-DSA alone) | [`74c6515c4c…`](https://stellar.expert/explorer/testnet/tx/74c6515c4c38fa86be8f31e5dd20fb9979276fbe411902b9e3d3a8fb0c9b8acb) |
| Finalize to Hybrid tx | [`f73a136776…`](https://stellar.expert/explorer/testnet/tx/f73a1367765ffbd2b878637a55c2205bb107d305bb23ba385276393ec8e82c1d) |
| Hybrid-signed tx (both signatures) | [`3b59f67a51…`](https://stellar.expert/explorer/testnet/tx/3b59f67a51c98800a1a9f55a7b41a2e3531c62889181aa5f4dd62d0b7e0132c5) |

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

Backend and contracts: _name_ (payee). Frontend: John. 

## Attribution and license

See `NOTICE.md`. License: TBD (choose before submission; Apache-2.0 is compatible with the examples we reference).

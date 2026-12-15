# CLAUDE.md

Guidance for Claude Code (and any AI assistant) working in this repo. Read this file first, then the doc that matches your task (table at the bottom).

## What this project is

Bulwark is a quantum-readiness toolkit for Stellar, built for Stellar Hacks: Full Orbit (Dec 14-29, 2026). Three parts: **Scanner** (explainable risk score), **Bypass Auditor** (finds ways around an ML-DSA signer in OpenZeppelin smart accounts), **Guard Vault** (Soroban contract account with canary-gated tightening). Two humans: the backend owner (contract, core, API, CLI) and John (frontend). Full intent in `docs/PRD.md`; boundaries in `docs/PRD.md`.

## Setup

```bash
# Stellar skills + docs MCP (run once per machine)
npx skills add https://github.com/stellar/stellar-dev-skill
# Docs MCP: https://developers.stellar.org/mcp  (Raven MCP: https://raven.stellar.org/mcp)
# Claude Code example (verify syntax with `claude mcp add --help`):
#   claude mcp add --transport http stellar-docs https://developers.stellar.org/mcp

cp .env.example .env
npm install
```

Toolchain targets Protocol 30: Stellar CLI 30.0.1, soroban-sdk 30.0.0, JS SDK 17.4.0, Node >= 22.12, Rust with the `wasm32v1-none` target.

## Commands

| Task | Command |
|---|---|
| Contract tests | `cargo test -p guard-vault` |
| Build contract | `stellar contract build` |
| All TS tests | `npm test` |
| API (fixture mode until real handlers land) | `npm run dev:api` |
| Web | `npm run dev:web` |
| Demo (API + web) | `npm run demo` |

## Hard rules

1. **Verify Stellar APIs before using them.** Use the Stellar docs MCP / Skills to confirm function names and signatures. Lines marked `VERIFY` are unconfirmed. Never guess an SDK signature and present it as fact.
2. **Never handle secrets.** No seeds, private keys or `.env` in git, logs, tests or fixtures (testnet throwaway keys generated in a script are fine, never committed). The API never receives or returns an ML-DSA seed and has no signing endpoints.
3. **Safety lives on chain.** Anything that prevents lockout belongs in the contract and needs a test in `contracts/guard-vault/src/policy.rs` (property test) or `test.rs`.
4. **Be honest.** Update the README status table only to what is verified on testnet. Label mocks as mocks. Unconfirmable claims score as "not done".
5. **Licenses.** Do not copy code from unlicensed repos (e.g. `brunomlr/mldsa-smart-account-demo`). Credit adapted code in `NOTICE.md`.
6. **Contracts first, then types, then docs, then UI.** If you change a shape, update in this order: `docs/CONTRACT_SPEC.md` -> contract -> `packages/core/src/types.ts` -> `docs/API.md` -> fixtures -> UI.
7. **Scope.** Do not add features outside `docs/PRD.md` "In" without the scope-change process there.
8. **Dependencies.** Pin exact versions; prefer releases at least two weeks old; add nothing without a reason noted in the PR.

## Workflow expectations

- Plan in a few lines before large edits; keep diffs small and focused; one concern per commit (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Run the relevant tests before saying something works; show the command and result.
- When a task touches both sides (backend and John's frontend), stop at the interface (`types.ts`, `docs/API.md`) and flag it.
- Ask the human when a decision changes scope, security properties or the public interface.

## Where to look

| If you are working on | Read |
|---|---|
| Why / who / what / scope / cut order | `docs/PRD.md` |
| System shape, migration flow, terms | `docs/ARCHITECTURE.md` |
| The contract, invariants, threats | `docs/CONTRACT_SPEC.md` |
| Auditor rules, scoring, self-audit | `docs/SCANNER_AND_AUDITOR.md` |
| API shapes | `docs/API.md`, `packages/core/src/types.ts` |
| UI, branding, voice | `docs/DESIGN.md` |
| Tests, fixtures, costs | `docs/TESTING.md` |
| Tickets, spikes, status | `docs/PLAN.md` |
| Submission, demo | `docs/SUBMISSION.md` |
| Past decisions | `docs/DECISIONS.md` |
| Collaboration, git | `CONTRIBUTING.md` |
| Security | `SECURITY.md` |

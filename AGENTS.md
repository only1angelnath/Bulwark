# AGENTS.md

Entry point for AI agents and for judges running the project. `CLAUDE.md` has the full working rules; this file is the short version.

## Run it

```bash
cp .env.example .env && npm install && npm run demo
cargo test -p guard-vault
```

(`npm run demo` is a stub until the web app lands; see the README status table for what really works.)

## Layout

- `contracts/guard-vault`: Soroban contract (Rust, soroban-sdk 30). Pure policy logic in `policy.rs`.
- `packages/core`: scanner, auditor, migration planner, shared types.
- `packages/api`: HTTP API. `packages/cli`: `bulwark` CLI.
- `apps/web`: frontend, styled per `docs/DESIGN.md`.

## Non-negotiables

- Target Protocol 30. Confirm Stellar API names against the Stellar docs MCP / Stellar Skills (see `CLAUDE.md`).
- No secrets in git. The ML-DSA seed never reaches the API.
- Keep the README status table truthful.
- Keep `internal/CONTRACT_SPEC.md`, `types.ts` and `docs/API.md` in sync.
- Do not copy unlicensed code (`NOTICE.md`).

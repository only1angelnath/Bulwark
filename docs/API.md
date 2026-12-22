# API

Base URL (dev): `http://localhost:8787`. JSON only. Types: `packages/core/src/types.ts`. Fixture mode serves `packages/core/fixtures/*` so the frontend can start on Day 1.

Errors: `{ "error": { "code": "BAD_ADDRESS", "message": "..." } }` with 4xx/5xx.

| Method | Path | Returns | Notes |
|---|---|---|---|
| GET | `/health` | `{ ok: true }` | |
| GET | `/scan/:addr` | `ScanResult` | G or C address; `?network=testnet` |
| GET | `/audit/:contractId` | `AuditResult` | OpenZeppelin smart accounts |
| POST | `/migrate/plan` | `MigrationPlan` | body `{ from, algorithm?, assets?: string[] }` |
| GET | `/vault/:id/status` | `VaultStatus` | reads views via RPC simulation |

Rules:
- The API never receives seeds or private keys, and never signs.
- Unsigned XDR is base64. Steps with `unsignedXdr: null` depend on an earlier step's result (e.g. the vault id).
- Read endpoints cache for a few seconds and include `scannedAtLedger`.
- CORS open in dev only.

`/audit` is live on testnet (read-only simulation). `AuditResult` includes `caveats` (show them next to the verdict) and `scannedAtLedger`. `/vault/:id/status` is live too (reads the vault's views; `404 NOT_A_VAULT` for other contracts, and the result carries `scannedAtLedger`). Only `/scan` still returns a fixture, marked with the header `x-bulwark-fixture: true`.

## CLI parity

`bulwark scan <addr>`, `bulwark audit <contractId>`, `bulwark plan <addr>`, `bulwark status <vaultId>` print the same data in readable form. The CLI is the fallback demo.

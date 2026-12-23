# API

Base URL (dev): `http://localhost:8787`. JSON only. Types: `packages/core/src/types.ts`. `packages/core/fixtures/*` holds the example shapes the frontend was built against; tests keep the live responses in the same shape.

Errors: `{ "error": { "code": "BAD_ADDRESS", "message": "..." } }` with 4xx/5xx.

| Method | Path | Returns | Notes |
|---|---|---|---|
| GET | `/health` | `{ ok: true }` | |
| GET | `/scan/:addr` | `ScanResult` | G or C address; `?network=testnet` |
| GET | `/audit/:contractId` | `AuditResult` | OpenZeppelin smart accounts |
| POST | `/migrate/plan` | `MigrationPlan` | body `{ from, pqPublicKey?, sparePqPublicKey?, target?: "Strict"\|"Hybrid", assets?, keepXlm?, timelockLedgers? }`. Public keys only; unknown fields are refused. Only the next step carries `unsignedXdr`: send it, then ask again |
| GET | `/vault/:id/status` | `VaultStatus` | reads views via RPC simulation |

Rules:
- The API never receives seeds or private keys, and never signs.
- Unsigned XDR is base64. Steps with `unsignedXdr: null` depend on an earlier step's result (e.g. the vault id).
- Read endpoints cache for a few seconds and include `scannedAtLedger`.
- CORS open in dev only.

`/audit` is live on testnet (read-only simulation). `AuditResult` includes `caveats` (show them next to the verdict) and `scannedAtLedger`. `/vault/:id/status` is live too (reads the vault's views; `404 NOT_A_VAULT` for other contracts, and the result carries `scannedAtLedger`). `/scan/:addr` is live for classic (G) addresses, read from Horizon: a C address gets `400 UNSUPPORTED_ADDRESS`, an unfunded account `404 ACCOUNT_NOT_FOUND`. No endpoint returns a fixture any more.

## CLI parity

`bulwark scan <addr>`, `bulwark audit <contractId>`, `bulwark status <vaultId>` print the same data in readable form (`--json` for raw). `bulwark plan <G>` takes `--pq-key <file>`, `--spare-key <file>` and `--target`. Exit codes: 0 ok, 1 not protected or plan blocked, 2 error. `bulwark keygen <folder>` and `bulwark migrate <folder> [--yes]` run a testnet migration with locally held keys. The CLI is the fallback demo.

<p align="center"><img src="./docs/assets/banner.svg" alt="Bulwark" width="100%" /></p>

<p align="center">
  <a href="https://bulwark-pq.vercel.app"><img src="https://img.shields.io/badge/Live_App-5B4BD6?style=for-the-badge" alt="Live app" /></a>
  <a href="https://bulwark-pq.vercel.app/docs"><img src="https://img.shields.io/badge/Documentation-20232B?style=for-the-badge" alt="Documentation" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Stellar-Testnet-5B4BD6?style=flat-square" alt="Stellar testnet" />
  <img src="https://img.shields.io/badge/Soroban-Rust-20232B?style=flat-square" alt="Rust" />
  <img src="https://img.shields.io/badge/React-TypeScript-5B4BD6?style=flat-square" alt="React and TypeScript" />
  <img src="https://img.shields.io/badge/ML--DSA-post--quantum-20232B?style=flat-square" alt="ML-DSA" />
  <img src="https://img.shields.io/badge/Hackathon-Full_Orbit-E47745?style=flat-square" alt="Stellar Hacks Full Orbit" />
</p>

**Adding a post-quantum key does not protect an account if another path still works without it.** Bulwark finds those paths and helps you close them, on Stellar testnet.

Built for **Stellar Hacks: Full Orbit** (Dec 14, 2026 to Jan 1, 2027). All code was written during the submission period.

> Testnet only, not yet audited. Bulwark shows exactly what your post-quantum key protects, and what it does not yet.

**Demo video:** https://youtu.be/jem8CuFikAA

## Who it's for

- **Smart account holders** who added a post-quantum key and need to know whether an old key can still get around it.
- **Wallet and account-kit teams** who want to check their authorization rules before shipping ML-DSA support.
- **Classic (G) account holders** who want to see their exposure and move funds somewhere that can require ML-DSA.

## Try it, no wallet needed

Open the [Bypass Auditor](https://bulwark-pq.vercel.app/dashboard/auditor) and press **Run live demo**. It creates a vulnerable account on testnet with a throwaway key, shows the bypass, then sends the fix on chain when you press **Sign and send the fix**.

## Screenshots

<table>
<tr>
<td width="50%"><img src="./docs/screenshots/landing.png" alt="Landing page" /><br /><sub>Landing page</sub></td>
<td width="50%"><img src="./docs/screenshots/overview.png" alt="Security overview" /><br /><sub>Security overview</sub></td>
</tr>
<tr>
<td width="50%"><img src="./docs/screenshots/scanner.png" alt="Readiness Scanner" /><br /><sub>Readiness Scanner</sub></td>
<td width="50%"><img src="./docs/screenshots/auditor.png" alt="Bypass Auditor" /><br /><sub>Bypass Auditor</sub></td>
</tr>
<tr>
<td width="50%"><img src="./docs/screenshots/protect.png" alt="Protect account" /><br /><sub>Protect account</sub></td>
<td width="50%"><img src="./docs/screenshots/vault.png" alt="Guard Vault in Strict" /><br /><sub>Guard Vault in Strict</sub></td>
</tr>
</table>

## What it does

| Tool                      | What you get                                                                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scanner**         | Paste a G address: an explained quantum-risk score from its signers, thresholds, assets and migration options                                                                 |
| **Bypass Auditor**  | Paste a smart account: every rule that authorizes an action without ML-DSA, with a suggested fix and, where removal leaves an ML-DSA rule behind, an unsigned fix transaction |
| **Guard Vault**     | A contract account that only tightens after an ML-DSA key has signed on chain and a timelock has passed                                                                       |
| **Protect account** | Move testnet funds into a vault and send from it, with your wallet, no terminal                                                                                               |

## Architecture

```mermaid
flowchart LR
  U[You] --> W[Web app]
  U --> C[CLI]
  W --> A[HTTP API<br/>read only, never signs]
  W --> K[Core library]
  C --> K
  A --> K
  K --> S[(Stellar testnet)]
  S --> V[Guard Vault contract]
```

Your ML-DSA seed is created and used on your device and is never sent to the API.

## How the vault tightens

```mermaid
flowchart LR
  L[Legacy<br/>wallet key] -->|add ML-DSA signer| P[PqAdded]
  P -->|canary: ML-DSA signs on chain| C[CanaryOk]
  C -->|timelock| H[Hybrid<br/>both keys for admin changes]
  H -->|timelock| S[Strict<br/>both keys for everything]
```

The phase only moves forward. In `Hybrid`, a transfer still needs only the wallet key, so funds are protected from `Strict` on.

## Bypass Auditor rules

| Rule    | Severity | Finds                                                 |
| ------- | -------- | ----------------------------------------------------- |
| BYP-001 | Critical | A rule that needs no ML-DSA signer                    |
| BYP-002 | High     | A threshold that can be met without the ML-DSA signer |
| BYP-003 | Critical | No lasting administrative rule with ML-DSA            |
| BYP-004 | Moderate | The ML-DSA rule expires                               |
| BYP-005 | High     | An unrecognised ML-DSA verifier                       |

## Status

Updated only with what is verified. Anything not "Working on testnet" is not claimed. Details and transaction links: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

| Component                                  | Status                                                                                                                                         | Evidence                                                                                                                                                                                                                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Guard Vault contract                       | Working on testnet                                                                                                                             | [CAFEQFQG…](https://lab.stellar.org/r/testnet/contract/CAFEQFQGKVA5FSCLVRUJX5UUEYEKWHYJYVYCWCFFDFULG63Z6VWWZHHU)                                                                                                                                                               |
| Hybrid verify (Ed25519 + ML-DSA-65)        | Working on testnet                                                                                                                             | [`3f1cc9f9e2…`](https://stellar.expert/explorer/testnet/tx/3f1cc9f9e23ee8a71592ff9d77bd494d069f9aafd9f29b9ad606c96ad0d77c17)                                                                                                                                                 |
| Canary + timelock flow                     | Working on testnet                                                                                                                             | canary [`7b6066181e…`](https://stellar.expert/explorer/testnet/tx/7b6066181e013a6287df8286b9f46df2e5c16ef0cbfaa0cf683856280d514461), finalize [`9db034800e…`](https://stellar.expert/explorer/testnet/tx/9db034800efaec617ab3235fcc15e55cad9b7a6be22694adff5e416afd5c2a03) |
| Classical-only and forged-PQ calls refused | Verified in enforcing simulation (not on-chain txs)                                                                                            | `docs/EVIDENCE.md`, unit tests                                                                                                                                                                                                                                               |
| Bypass fix sent on chain                   | Working on testnet: live demo (throwaway key) and wallet-signer path | [demo key](https://stellar.expert/explorer/testnet/tx/4e3b82fb31165a629f4ea320d77825c89cfde7e85f63015aa31983a3bdc76abb), [wallet-signer path, test key](https://stellar.expert/explorer/testnet/tx/ceecdebffec650f6b6364d3979da01d8f146cc94ae586dcbf6ab845309dbdef5) |
| Lockout guard                              | Unit tests only                                                                                                                                | `cargo test -p guard-vault`                                                                                                                                                                                                                                                  |
| Scanner                                    | Working for classic (G) accounts on testnet (unit-tested; 7 testnet fixture accounts)                                                          | `scripts/scanner-fixtures.ts`, `deployments/testnet-scanner.json`                                                                                                                                                                                                          |
| HTTP API                                   | `/audit`, `/scan` and `/vault/:id/status` live on testnet                                                                                | `packages/api`                                                                                                                                                                                                                                                               |
| Bypass Auditor                             | Working on testnet (4 fixture accounts, read-only)                                                                                             | `deployments/testnet-audit.json`, `npm run audit:testnet`                                                                                                                                                                                                                  |
| Migration planner                          | Plans from chain state, builds the next unsigned step; full migration to Strict run on testnet, one-signature transfers rejected in simulation | `scripts/migrate-full.ts`, `deployments/testnet-migration.json`                                                                                                                                                                                                            |
| Web UI                                     | Live on testnet: scan, audit, move funds into a vault and send from it                                                                         | https://bulwark-pq.vercel.app                                                                                                                                                                                                                                                  |
| CLI                                        | `scan`, `audit`, `status`, `plan`, `keygen`, `migrate` on testnet                                                                  | `packages/cli`, `npm run bulwark -- --help`                                                                                                                                                                                                                                |

## Deployed on testnet

> **Security fix, Dec 25:** a `record_canary` call could cover other calls with the ML-DSA signature alone. The contract and runs below use the fixed code.

| Item                               | ID / hash                                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Guard Vault contract               | [`CAFEQFQGKVA5FSCLVRUJX5UUEYEKWHYJYVYCWCFFDFULG63Z6VWWZHHU`](https://lab.stellar.org/r/testnet/contract/CAFEQFQGKVA5FSCLVRUJX5UUEYEKWHYJYVYCWCFFDFULG63Z6VWWZHHU) |
| Wasm sha256                        | `f66153f1323a7c3b2e2a5b3d41e64d6cc9dd365a1ea6ab973d04244d2d8c0d7e`                                                                                               |
| Canary tx (ML-DSA alone)           | [`7b6066181e…`](https://stellar.expert/explorer/testnet/tx/7b6066181e013a6287df8286b9f46df2e5c16ef0cbfaa0cf683856280d514461)                                     |
| Finalize to Hybrid tx              | [`9db034800e…`](https://stellar.expert/explorer/testnet/tx/9db034800efaec617ab3235fcc15e55cad9b7a6be22694adff5e416afd5c2a03)                                     |
| Hybrid-signed tx (both signatures) | [`3f1cc9f9e2…`](https://stellar.expert/explorer/testnet/tx/3f1cc9f9e23ee8a71592ff9d77bd494d069f9aafd9f29b9ad606c96ad0d77c17)                                     |

## How to run

**Fastest:** use the live app at https://bulwark-pq.vercel.app. Wallet features use Freighter on Testnet: the extension on desktop, or the Freighter (Varial) app on phones.

**Locally.** Prerequisites: Node >= 22.12. Rust with the `wasm32v1-none` target and Stellar CLI 30.x are needed only for the contracts.

```bash
git clone https://github.com/only1angelnath/Bulwark && cd Bulwark
cp .env.example .env
npm install
npm run demo          # starts the API (:8787) and the web app together; Ctrl+C stops both
```

**Environment variables.** The defaults in `.env.example` point at public testnet endpoints and need no secrets. `API_PORT` changes the API port. The two `GUARD_VAULT_*` values are filled in only if you deploy your own contract.

**Command line:**

```bash
npm run bulwark -- --help   # scan, audit, status, plan, keygen, migrate (only `migrate --yes` signs)
npm run bulwark -- audit CBYW572RD2FKDPBV5I24IT25X4JOS6TDLRUN5NCYVCYQFFZ4XMXLCH6W   # a bypass, found (exit code 1)
npm run fix-demo            # deploy a vulnerable account, fix it on chain, audit again
npm run bulwark -- keygen ~/bulwark-demo     # funded testnet account and keys
npm run bulwark -- migrate ~/bulwark-demo    # show the plan; add --yes to run it
```

## Tests

```bash
cargo test -p guard-vault   # contract
npm run build -w @bulwark/core && npm test   # TypeScript
```

## Limits (please read)

- Only the account's own authorization becomes post-quantum. A transaction's source account and fee payer still sign with Ed25519 until SDF ships post-quantum signers for classic accounts (Stage 2, target Q1 2027). For classic accounts, the vault is an interim bridge; the Auditor and canary approach stay useful afterwards.
- In the `Hybrid` phase, signer changes and upgrades need both signatures, but a token transfer still needs only Ed25519. Funds are protected from `Strict` on, so the migration plan ends there by default.
- Bulwark cannot help if an account key is already compromised.
- The Auditor can send a fix with your Freighter wallet only when that wallet is the flagged rule's single signer. For other setups it prepares an unsigned transaction, and signing that one elsewhere has not been tested. The live demo signs with a throwaway key.
- `npm audit` reports 4 moderate advisories, from `axios` (via `@stellar/stellar-sdk`) and `semver` (via `@stellar/freighter-api`).
- Testnet only. Unaudited. Community ML-DSA verifiers and smart-account kits are unaudited too.
- Scores are risk indicators, not predictions of when quantum attacks arrive.
- The vault's lockout guard counts signers; it cannot tell whether you still hold a key or whether it can sign. Prove a new key with a canary before removing an old one.
- Vault storage lifetime is extended for about 60 days by signer changes and similar admin calls. A vault left idle longer may need its entries restored before use.

## Docs

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Evidence](docs/EVIDENCE.md) · [Design](docs/DESIGN.md) · [Security](SECURITY.md) · [Attribution](NOTICE.md)

## License

Apache-2.0, see `LICENSE`.

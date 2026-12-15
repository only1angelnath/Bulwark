# Scanner scoring

Score 0 (low risk) to 100 (high risk), as a sum of explainable factors, capped at 100. Every factor returns `id, severity, points, title, why, evidence, fix`. No factor, no points.

Important framing: on Stellar a G-address IS the Ed25519 public key, so every classic account's key is visible from creation. "Is the key exposed?" is always yes, so the score is about **what an attacker gains and how easily the owner can mitigate**, not a binary exposure check.

## Bands

0-19 info/low, 20-39 low, 40-59 moderate, 60-79 high, 80-100 critical. Always show the band label with the number.

## Factors (initial set, tune after testing on real accounts)

| id | Applies to | Points | Rule |
|---|---|---|---|
| `single-ed25519-signer` | classic | 35 | One signer, weight meets all thresholds |
| `weak-multisig` | classic | 20 | Multisig but all signers Ed25519 (still all classical) |
| `value-at-risk` | both | 0-25 | Scales with USD value held (log scale); omit if no price |
| `classical-only-contract-account` | contract | 30 | Contract account with only Ed25519/secp256r1 signers (passkey is also quantum-vulnerable) |
| `pq-signer-present-not-required` | contract | 15 | Has ML-DSA signer but a bypass exists (links to Auditor findings) |
| `sensitive-actions-classical` | contract | 10 | Signer changes/upgrades need no ML-DSA |
| `clawback-asset-held` | classic | 5 | Issuer can reclaim; affects migration, not exposure |
| `auth-required-asset-held` | classic | 5 | Issuer approval needed; migration may be impossible |
| `no-migration-path` | classic | 10 | A held asset blocks a SAC transfer |
| `pq-protected` | both | -40 | Zero bypass found by Auditor and ML-DSA required for all actions (floor 0) |

## Caveats shown with every score (`ScanResult.caveats`)

- Tx source and fee payer still sign with Ed25519 until SDF Stage 2 ships (target Q1 2027).
- Does not help if the key is already compromised.
- The score is a risk indicator, not a prediction of when quantum attacks arrive.
- Prices (if shown) are indicative.

## Testing

Table-driven tests with fixture accounts: single key, 2-of-3 multisig, smart account with passkey only, smart account hybrid, smart account with bypass. Assert factor ids, points and band, and that every factor has non-empty `why`.

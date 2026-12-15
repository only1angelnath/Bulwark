# Day-1 spikes (Dec 14-15)

Do these before building anything on top. Record results here (numbers, links, decisions). If a spike fails, see the fallback.

| # | Spike | Owner | Pass criteria | Fallback |
|---|---|---|---|---|
| 1 | ML-DSA-65 verify inside our own contract on testnet (start from soroban-examples `ml_dsa_account`, Apache-2.0, credit it) | Backend | Valid sig accepted, bad sig rejected on testnet; CPU and tx size recorded for a Both proof | Try ML-DSA-44; hash-only key storage; reduce proof size |
| 2 | Browser sign of an auth entry with `@noble/post-quantum` via `authorizeEntry` | Backend + John | Signed entry verifies on chain; time per signature measured | Move signing to CLI/Web Worker; ML-DSA-44 |
| 3 | What does the wallet's `signAuthEntry` sign (Ed25519 leg of the hybrid proof)? | John | We can produce an Ed25519 sig over the same `signature_payload` | Classical leg signed by an in-browser key for the demo (label it); CLI path |
| 4 | OZ v0.8.0 views for reading context rules and signers | Backend | We can list rules, signers, policies, expiry for a deployed OZ smart account | Read raw storage via RPC; say so in the result |
| 5 | Ledger timing and TTL constants | Backend | Set `timelock_ledgers` for demo and TTL constants from real numbers | n/a |
| 6 | RPC data available for scanner (signers, thresholds, flags) | Backend | Can fetch a classic account's signers/flags without Horizon, or accept Horizon | Use Horizon, note EOL risk |

Also: confirm exact function names with the Stellar docs MCP / Skills, and ask in the Stellar Hacks Telegram whether anyone has working ML-DSA examples with hybrid proofs.

## Results log

(append below as you go)

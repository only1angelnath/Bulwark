# ROADMAP (after the hackathon)

Aligned with SDF's public plan: Stage 2 (PQ signers for classic accounts, Q1 2027 target), Stage 3 (readiness to retire Ed25519, Q2 2027 target; timing decided with the community).

## Near term (Jan-Feb 2027)
- Independent review of Guard Vault; fix findings.
- Auditor support for Crossmint v3 and custom `__check_auth` accounts.
- Publish `@bulwark/core` and the CLI under an available name.
- Mainnet read-only scanning; keep write flows on testnet until audited.

## When Stage 2 ships
- Add an in-place path for classic accounts (no address change, no fund movement) and retire the vault bridge for that use case.
- Scanner starts recognizing PQ signers on classic accounts; scoring updated.
- Keep the Auditor and canary pattern: both still apply to any signer rollout.

## Stage 3 readiness
- "Ed25519 retirement readiness" report per account: what breaks, what must be migrated, cost.
- Batch exposure view for treasuries and custodians.

## Ideas
Shared ML-DSA context-string convention proposal for the ecosystem; verifier allowlist registry; monitoring/alerts when a smart account's rules change.

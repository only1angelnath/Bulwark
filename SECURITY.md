# SECURITY

Bulwark is a hackathon project: **testnet only, unaudited**. This file is the practice we follow and the checklist we run before submission.

## Reporting

Open a private message to the maintainers (contact in README) rather than a public issue for anything that could affect users after the hackathon.

## Secrets and seeds

- Never commit: seeds, private keys, `.env`, funded testnet secrets. `.gitignore` covers common names; do not rely on it.
- The ML-DSA seed is generated in the user's browser or CLI, encrypted with their passphrase, and **never sent to the API**. The API has no signing endpoints.
- Do not log request bodies, XDR with embedded secrets, or seeds. Do not show a seed anywhere except the backup screen.
- Test keys come from fixed, clearly labelled test seeds or are generated at run time and discarded.
- If a secret is committed: rotate it, remove it from history (`git filter-repo`), tell the team.

## Dependencies

Pin exact versions in lockfiles; prefer releases at least two weeks old; review new dependencies (maintainers, downloads, recent changes) before adding; no postinstall surprises. For Stellar: use the versions in the hackathon Resources tab. If reusing a ZK contract built with soroban-sdk 25.0.0-25.2.x, rebuild (not applicable unless we add ZK).

## Contract safety practices

- Keep policy logic pure and property-tested (`policy.rs`).
- Every admin function self-authorizes.
- Lockout guard enforced on chain.
- No full ML-DSA public keys in events (per-tx event size limit).
- Treat panics in `__check_auth` as authorization failures; make sure no panic can lock a healthy account.
- Read Stellar's DeFi security standards and best practices (linked in Resources).
- Community ML-DSA verifiers and smart-account kits are unaudited; the Auditor flags unknown verifiers (BYP-005).

## Web and API

- Validate all addresses and inputs server-side (`G...`/`C...` format, network allowlist).
- CORS open only in dev; rate-limit the public demo API if hosted.
- No analytics or third-party scripts in the app beyond fonts.
- UI never says "safe" or "quantum-proof".

## Pre-submission checklist

- [x] `git log -p | grep -iE "seed|secret|S[A-Z2-7]{55}"` shows nothing sensitive
- [x] `.env` not tracked; `.env.example` has placeholders only
- [ ] Self-audit checklist in `internal/SCANNER_AND_AUDITOR.md` completed
- [x] README limits section is accurate
- [x] Testnet badge and mainnet warning verified in UI
- [x] Dependencies pinned and reviewed

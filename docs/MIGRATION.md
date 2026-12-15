# Migration: classic G account to Guard Vault

Goal: move holdings into a contract account that can require ML-DSA, without ever risking lockout. This is an interim bridge until SDF's classic-account PQ signers (Stage 2) exist; after that, upgrading a G account in place will likely be preferable. Say so in the UI.

## Plan (backend `POST /migrate/plan`)

0. Preflight: scan the account, check assets, fund reserve estimate. Refuse (with reasons) if a held asset has flags that make a SAC transfer impossible or unsafe; warn on clawback.
1. `deploy-vault`: deploy Guard Vault with the user's Ed25519 key (signed by wallet).
2. `transfer-asset` (one per asset): SAC `transfer` from the G account to the vault, leaving the base reserve behind. Each step simulated.
3. `add-pq-signer`: `add_signer(MlDsa65, pk)`, authorized by the vault's classical signer.
4. `record-canary`: ML-DSA-only call. If it lands, the PQ path works end to end.
5. `begin-tighten(Hybrid)`: authorized under current policy; starts timelock.
6. `finalize-tighten`: after the timelock. Vault now requires both signatures for sensitive actions.
7. Optional later: `Strict`, then `PqOnly` (needs 2 PQ signers).

Never remove the classical signer in the same transaction that adds the PQ signer. The contract also forbids removals that would lock the account.

## Client responsibilities (browser or CLI)

- Generate ML-DSA-65 seed locally, encrypt with a passphrase, force a backup confirmation before step 3.
- Sign auth entries with `authorizeEntry`, using the context string `bulwark/v1`.
- Show each step's signer lane and estimated fee before signing.

## Edge cases to handle or reject clearly

Held assets with clawback or auth-required flags; trustlines to unknown issuers; accounts with open offers or sponsorships (reject with explanation); insufficient XLM for fees and rent; wallet cannot sign Soroban auth entries (use CLI path).

## Demo account setup

Pre-create testnet accounts: simple single-key, one with a clawback asset, one OZ smart account with a bypass. Script in `scripts/`.

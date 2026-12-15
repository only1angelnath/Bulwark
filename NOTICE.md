# Attribution

Bulwark was built from scratch during Stellar Hacks: Full Orbit (Dec 14-29, 2026).

Third-party material we reference or adapt, with licenses:

- `stellar/soroban-examples` `ml_dsa_account` (Apache-2.0): the ML-DSA verify call pattern in `__check_auth`.
- `lightsail-network/manatee-wallet` (MIT): referenced for key/signature formats and the verifier approach. No code copied unless noted inline.
- `OpenZeppelin/stellar-contracts` v0.8.0: context-rule model our Auditor reads. We call its public views only.
- `@noble/post-quantum`: ML-DSA signing in the browser/CLI.

Not used: `brunomlr/mldsa-smart-account-demo` (no license in the repository). We read it for ideas only and copied nothing.

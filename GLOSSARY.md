# GLOSSARY

| Term | Meaning |
|---|---|
| **ML-DSA** | NIST-standardized (FIPS 204) post-quantum signature scheme. Parameter sets 44, 65, 87. |
| **Protocol 30 "Bell"** | Stellar upgrade (Nov 2026) adding ML-DSA verification host functions for contracts. |
| **CAP-87** | The Core Advancement Proposal behind ML-DSA verification. |
| **Contract account** | A Soroban contract that implements `__check_auth`; its address is a `C...` address. |
| **`__check_auth`** | Function the host calls to authorize a contract account; gets payload, signature(s), contexts. |
| **Signature payload** | 32-byte hash of the authorization entry preimage that signers sign. |
| **Auth context** | One authorized invocation (contract, function, args) within an entry. |
| **Classical (signer/lane)** | Ed25519, secp256r1/passkey: vulnerable to a sufficiently powerful quantum computer. |
| **PQ (signer/lane)** | Post-quantum, here ML-DSA. |
| **Hybrid** | Requiring both a classical and a PQ signature over the same payload. |
| **Both / Classical / PqOnly** | The three authorization requirements (`Req`). |
| **Phase** | Vault state: Legacy, PqAdded, CanaryOk, Hybrid, Strict, PqOnly. Only moves forward. |
| **Canary** | A PQ-only no-op action that, once it lands on chain, proves the whole ML-DSA path works. |
| **Tightening** | Moving to a stricter phase, after a canary and a timelock. |
| **Timelock** | Ledger delay between `begin_tighten` and `finalize_tighten`. |
| **Lockout guard** | On-chain check that refuses changes that would leave the account unable to authorize anything. |
| **Bypass** | An authorization path that does not require ML-DSA when the owner believes it does. |
| **Context rule** | In OpenZeppelin smart accounts: which signers/policies authorize which actions. |
| **External signer** | OZ signer type `(verifier contract, key data)`; ML-DSA signers use this. |
| **Verifier** | Contract that checks an External signer's signature. |
| **Stage 1/2/3** | SDF's quantum plan: ML-DSA in contracts (live), PQ signers for classic accounts (Q1 2027 target), readiness to retire Ed25519 (Q2 2027 target). |
| **SAC** | Stellar Asset Contract: contract interface for classic assets. |
| **Clawback / auth-required** | Issuer-controlled asset flags that affect whether an asset can be safely moved. |
| **Trustline** | A classic account's opt-in to hold an asset. |
| **XDR** | Stellar's binary serialization format for transactions and ledger data. |
| **TTL / state archival** | Soroban storage entries expire unless extended; archived entries need restoring. |
| **RPC** | Stellar RPC node API used to simulate and submit transactions. |
| **BUIDL** | DoraHacks term for a hackathon project submission. |

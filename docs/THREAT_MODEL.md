# Threat model

## Assets
User funds in the vault; ML-DSA seed; integrity of the tightening state machine.

## Adversaries
1. **Future quantum attacker**: can forge Ed25519/secp256r1 signatures, not ML-DSA. Goal: move funds or change signers.
2. **Lockout by user error**: loses a seed, removes the wrong signer, skips a step.
3. **Malicious/buggy tooling**: a wrong verifier, wrong context string, bad plan XDR.
4. **Phishing/confused-deputy**: tricks user into signing a bad plan step.

## Mitigations

| Threat | Mitigation |
|---|---|
| Forge classical sig to run sensitive actions | Hybrid/Strict/PqOnly require ML-DSA for sensitive actions |
| Quantum attacker upgrades the contract | `upgrade` is Sensitive (needs ML-DSA from Hybrid on) |
| Remove last PQ signer | `remove_signer` rejects removals that make the phase unsatisfiable |
| Skip proving PQ works | Canary required before any tightening; canary must be PQ-only and bound to the named signer |
| Hasty tightening | Timelock between begin and finalize; cancel available |
| Seed loss | Backup confirmation in UI; PqOnly needs 2+ PQ signers; documented limits |
| Wrong context string | Single documented `ctx`; tests for wrong-ctx rejection |
| Replay | Host auth framework: nonce, expiry, payload binds network + invocation tree |
| Bad plan XDR | Plan steps shown in plain language; simulated before display; user signs locally |
| Seed leaks to backend | API has no signing endpoints; architecture rule; test asserting no seed fields in any request type |

## Out of scope / residual risk

Tx source and fee payer remain Ed25519 until Stage 2. Compromised G key before migration. Unaudited code and community verifiers. Host/SDK bugs. Quantum timeline is unknown; the score is not a prediction.

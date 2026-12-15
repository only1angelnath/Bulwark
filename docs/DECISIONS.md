# DECISIONS (ADR log)

Format: date, status (accepted/proposed/superseded), context, decision, consequences. Add new entries at the bottom. Scope changes also land here (see `docs/PRD.md`).

## ADR-001: Product is the safety layer, not another signer (2026-12-15, accepted)
Context: several ML-DSA signers/wallets already exist; a bare "quantum-safe account" is listed in the hackathon Ideas tab. Decision: build Scanner + Bypass Auditor + Guard Vault with canary-gated tightening. Consequence: Innovation score comes from the auditor and canary; we must not spend time on wallet features.

## ADR-002: Hybrid (both signatures), not either/or (accepted)
Context: Stellar docs warn alternatives let a forged classical signature bypass ML-DSA. Decision: the vault supports `Both`; either/or is never offered. Consequence: larger auth payloads; cost must be measured.

## ADR-003: Policy derived from phase, no stored Policy (accepted)
Context: a separate stored policy could disagree with the phase. Decision: requirement = f(phase, call class). Consequence: simpler invariants, fewer states to test.

## ADR-004: Canary before any tightening (accepted)
Context: a mis-signed PQ path would lock the owner out. Decision: tightening requires an on-chain PQ-only canary from a still-registered signer, then a timelock. Consequence: extra steps in migration UX; strongest demo moment.

## ADR-005: Seed never leaves the client; API never signs (accepted)
Decision: the API builds unsigned XDR and reads state only. Consequence: signing code lives in `core` and runs in browser/CLI; simpler threat model.

## ADR-006: Context string `bulwark/v1` (accepted)
Context: no Stellar-wide standard; existing projects each use different contexts so signatures are not portable. Decision: fixed ASCII context in contract config, documented in README. Consequence: our signatures only verify against our vault.

## ADR-007: ML-DSA-65 default, algorithm recorded per key (accepted)
Decision: default ML-DSA-65; store `Alg` per signer so 44/87 can be added without a migration. Consequence: key-length checks per algorithm.

## ADR-008: TypeScript core shared by API, CLI and web (accepted)
Decision: scanner/auditor/planner in TS using `@stellar/stellar-sdk`. Consequence: John shares types directly; one implementation, three surfaces.

## ADR-009: Hono for the API, React + Vite for web (proposed, John to confirm web)
Decision: small, fast to write, easy to test. Consequence: none blocking; revisit only if John prefers another framework.

## ADR-010: Honest interim-bridge framing (accepted)
Context: SDF Stage 2 will let classic accounts add PQ signers in place (Q1 2027 target). Decision: present the vault as a bridge, and the Auditor/canary/migration safety as lasting value. Consequence: README and pitch say it up front; judges cannot catch us overclaiming.

## ADR-011: Full-key vs hash-only signer storage (open)
Decide after spike 1 using measured rent and auth size. Record numbers in `docs/TESTING.md`.

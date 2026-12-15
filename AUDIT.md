# AUDIT.md: the Bypass Auditor (and how we audit ourselves)

Two meanings of "audit" in this project, both covered here:

1. **The product feature**: the Bypass Auditor that audits other people's smart accounts.
2. **Self-audit**: how we check our own contract and code before submission (checklist at the bottom; wider security practice is in `SECURITY.md`).

## Part 1: Bypass Auditor

**One sentence:** it answers "if I add an ML-DSA signer to this account, is every action actually gated by it?"

**Why it is the differentiator:** other projects add signers. The Stellar docs warn that signers listed side by side are alternatives, so a quantum attacker who forges the classical signature never needs the ML-DSA one. Nobody ships tooling that finds that.

**Scope:** OpenZeppelin smart accounts v0.8.0+. Crossmint v3 and custom accounts are roadmap (see `SCOPE.md`). Anything else returns `INFO-001`.

**Output contract:** `AuditResult` in `packages/core/src/types.ts` (rules as nodes, findings with severity, `protected` verdict). `protected` is true only if no rule can authorize an action without ML-DSA and no trap finding of severity high or critical remains.

**Honesty rules:** the Auditor states what it checked and what it did not (verifier code not reviewed, policy contracts not analysed beyond known types). It never says "secure", only "no bypass found by these rules". If it had to degrade (e.g. raw storage instead of views), it says so in the result.

## Rules

Input: an OpenZeppelin smart account (v0.8.0+) contract id. Output: `AuditResult` (rules as nodes, findings with severity and a suggested fix).

**Model (from OZ docs):** signers are `(verifier, key_data)` pairs grouped into context rules; each rule says which signers and policies an action needs; in a rule with no policies every signer must sign; the client chooses which rule an action uses, so any rule that matches without ML-DSA is a bypass. An ML-DSA signer is an `External` signer pointing at an ML-DSA verifier contract.

A rule "requires PQ" only if **every** way to satisfy it includes an ML-DSA signer. The account is `protected` only if every rule that can authorize an action requires PQ.

## Rules

| id | Severity | Detects | Suggested fix |
|---|---|---|---|
| BYP-001 | critical | A rule that matches an action and needs no ML-DSA signer (e.g. passkey alone), including `Default` rules that overlap `CallContract` rules | `remove_context_rule`, or add the ML-DSA signer to the rule |
| BYP-002 | high | Threshold dilution: adding a signer to a threshold-policy rule leaves the threshold unchanged (2-of-2 becomes 2-of-3, ML-DSA not required) | Raise the threshold with the signer |
| BYP-003 | critical | Last administrative rule: no unexpiring `Default`/`CallContract(self)` rule includes an ML-DSA signer, or removing a rule would leave none (nothing could ever change the account again) | Add an unexpiring admin rule with ML-DSA before removing anything |
| BYP-004 | moderate | A rule that carries the ML-DSA requirement expires, after which a weaker rule may be the only match | Remove expiry or schedule replacement |
| BYP-005 | high | ML-DSA signer points to a verifier that is unknown, upgradable, or unaudited (check against an allowlist: Manatee verifier, ours) | Use a stateless, non-upgradable verifier |
| BYP-006 | moderate | Signer key data is not a plausible hash/key length for the verifier, or two verifiers disagree on context string | Re-add the signer with the right format |
| BYP-007 | info | Removing the old signer in the same transaction that adds the new one is queued/prepared (lockout risk) | Split into separate transactions; canary first |
| INFO-001 | info | Account is not an OZ smart account / unsupported | Show scanner result only |

## Implementation notes

- Read rules via the OZ view functions (confirm names on Day 1, spike 4). If views are missing, degrade to reading raw storage and say so in the result.
- Reduce each rule to a boolean formula over signers/policies, then evaluate "can this rule be satisfied without any PQ signer?".
- Every finding links to a prepared unsigned fix transaction when one exists. Never auto-submit.
- Build a fixture set of smart accounts on testnet that exhibit each rule (BYP-001..004), deploy them, and use them in tests and in the demo.
- External `External` signers sign `sha256(preimage.to_xdr())` from v0.8.0; earlier versions differ. Warn on <0.8.0.

## Evaluation model (how a rule becomes a verdict)

1. Read every context rule: context type, signers (verifier, key data), policies, expiry.
2. Classify each signer: PQ if its verifier is a known ML-DSA verifier (allowlist in `packages/core`), classical if Ed25519/secp256r1/passkey verifiers, otherwise `other`.
3. For each rule, compute whether it can be satisfied without any PQ signer: no policies means all signers must sign; a threshold policy means any `threshold` signers can; custom policies are treated conservatively (assume bypass possible and flag as "unanalysed policy").
4. Group rules by the actions they can match (a `Default` rule matches everything; `CallContract(addr)` matches that contract). An action is **bypassable** if any matching rule can be satisfied without PQ.
5. `protected = no bypassable action && an unexpiring admin rule includes a PQ signer`.

## Fixture accounts (testnet) required for tests and demo

| Fixture | Expected |
|---|---|
| `clean-hybrid` | `protected: true`, no findings above info |
| `passkey-bypass` | BYP-001 critical |
| `threshold-diluted` | BYP-002 high |
| `last-admin-gone` | BYP-003 critical |
| `expiring-pq-rule` | BYP-004 moderate (P1) |

Deployment script: `scripts/deploy-fixtures.sh` (to be written in BE-10). Record ids in `docs/FIXTURES.md` after deploying.

## Part 2: Self-audit checklist (before submission)

Contract:
- [ ] Every invariant in `docs/CONTRACT_SPEC.md` maps to a test (table in `TESTING.md`).
- [ ] No panic path reachable by a non-authorized caller that could brick the account.
- [ ] `__check_auth` verifies both signatures over the same payload; wrong context string rejected.
- [ ] Admin functions all call `self_auth`; none can be invoked unauthenticated.
- [ ] `remove_signer`, `begin_tighten`, `finalize_tighten` re-check satisfiability.
- [ ] Storage TTLs extended; archived-state behaviour understood and documented.
- [ ] No full ML-DSA keys in events.
- [ ] Integer arithmetic checked (`overflow-checks = true` is set; counts cannot underflow).
- [ ] Read the Stellar DeFi security standards linked from the hackathon Resources tab.

Product:
- [ ] Auditor false-positive and false-negative tests pass on all fixtures.
- [ ] README states limits (tx source still Ed25519, unaudited, testnet).
- [ ] No claim in UI or docs says "safe" or "quantum-proof".

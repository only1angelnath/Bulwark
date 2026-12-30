/**
 * Bypass Auditor core (pure logic, no network). Answers one question for an OpenZeppelin smart account:
 * "is every action actually gated by an ML-DSA signature?"
 *
 * Input is plain data already read from chain (see packages/core reader). Output is `AuditResult`.
 * It never says "secure". Its strongest claim is "no bypass found by these rules".
 *
 * Model (OZ stellar-contracts v0.8.0): the client picks the context rule per action, so ANY rule that
 * matches the action and can be satisfied without ML-DSA is a bypass. A rule with no policies needs
 * every one of its signers. A simple-threshold policy needs `threshold` of the rule's signers, so the
 * rule can be satisfied without ML-DSA when at least `threshold` non-PQ signers exist.
 */
import type { AuditFinding, AuditResult, Network, RuleNode, Severity } from "./types.js";

export type AuditSignerKind = "pq" | "classical" | "delegated" | "unknown-verifier";
export interface AuditSigner { kind: AuditSignerKind; verifier: string | null; keyDataHex: string; delegate: string | null }
/** `threshold` is the effective M of a simple-threshold policy; null means a policy we cannot analyse. */
export interface AuditPolicy { address: string; threshold: number | null }
export type AuditRuleType =
  | { kind: "Default" }
  | { kind: "CallContract"; contract: string }
  | { kind: "CreateContract" }
  | { kind: "CreateContractExternalRef" };
export interface AuditRule {
  id: number; name: string; type: AuditRuleType;
  signers: AuditSigner[]; policies: AuditPolicy[]; validUntil: number | null;
}
export interface AuditInput {
  contractId: string; network: Network; rules: AuditRule[];
  /** false if some rules could not be read: the verdict can then never be "protected". */
  complete: boolean;
  /** current ledger; rules whose validUntil is below it can no longer authorize anything. */
  currentLedger?: number;
}

const SEV_ORDER: Record<Severity, number> = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };
const isPq = (s: AuditSigner) => s.kind === "pq";
const short = (a: string) => (a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

type Satisfy = { mode: "needs-pq" } | { mode: "bypass" } | { mode: "unanalysed" };

/** Can this rule be satisfied by a signer set with no ML-DSA signer in it? */
function satisfy(rule: AuditRule): Satisfy {
  const nonPq = rule.signers.filter((s) => !isPq(s)).length;
  if (rule.policies.length === 0) return rule.signers.some(isPq) ? { mode: "needs-pq" } : { mode: "bypass" };
  if (rule.policies.some((p) => p.threshold === null)) return { mode: "unanalysed" };
  const t = Math.max(...rule.policies.map((p) => p.threshold as number));
  return nonPq >= t ? { mode: "bypass" } : { mode: "needs-pq" };
}

const active = (r: AuditRule, ledger?: number) => !(ledger !== undefined && r.validUntil !== null && r.validUntil < ledger);
const scope = (r: AuditRule) => (r.type.kind === "Default" ? "any action" : r.type.kind === "CallContract" ? `calls to ${short(r.type.contract)}` : "contract creation");

export function auditAccount(input: AuditInput): Omit<AuditResult, "scannedAtLedger"> {
  const findings: AuditFinding[] = [];
  const add = (f: AuditFinding) => findings.push(f);
  const nodes: RuleNode[] = [];
  const pqExists = input.rules.some((r) => r.signers.some(isPq));
  let bypassSeen = false;

  // Removing a rule is only offered when a lasting ML-DSA rule for any action stays behind.
  const usable = (r: AuditRule) => r.type.kind === "Default" && r.validUntil === null && r.signers.some(isPq) &&
    satisfy(r).mode === "needs-pq" && r.policies.every((p) => (p.threshold ?? Infinity) <= r.signers.length);
  const removable = (rule: AuditRule) => (input.complete && input.rules.some((o) => o.id !== rule.id && usable(o)) ? { removeRuleId: rule.id } : {});

  for (const r of input.rules) {
    const live = active(r, input.currentLedger);
    const sat = satisfy(r);
    const hasPq = r.signers.some(isPq);
    const thr = r.policies.find((p) => p.threshold !== null)?.threshold ?? null;

    if (live) {
      if (sat.mode === "bypass" && !hasPq) {
        bypassSeen = true;
        add({
          id: "BYP-001", severity: "critical", ruleId: r.id,
          title: `Rule #${r.id} "${r.name}" authorizes ${scope(r)} without ML-DSA`,
          why: `This rule can be satisfied by classical signers alone. A quantum computer powerful enough to break Ed25519 could use it to act on the account, whatever other rules require. The client chooses which rule an action uses, so the strongest rule does not protect the weakest one.`,
          fix: { description: `Remove rule #${r.id}, or add an ML-DSA signer to it. Before removing it, make sure an ML-DSA-protected administrative rule exists.`, ...removable(r) },
        });
      } else if (sat.mode === "bypass" && hasPq) {
        bypassSeen = true;
        add({
          id: "BYP-002", severity: "high", ruleId: r.id,
          title: `Rule #${r.id} "${r.name}" has an ML-DSA signer that is not required`,
          why: `The rule's threshold policy needs ${thr} signer(s), and it has at least that many classical signers. Those alone can approve ${scope(r)}, so the ML-DSA signer adds nothing. This is the 2-of-2 that quietly became 2-of-3.`,
          fix: { description: `Raise the threshold so every satisfying set includes the ML-DSA signer, or move the ML-DSA signer into a rule without a threshold policy.`, ...removable(r) },
        });
      } else if (sat.mode === "unanalysed") {
        bypassSeen = true; // conservative: we cannot show it is protected
        add({
          id: "POL-001", severity: "moderate", ruleId: r.id,
          title: `Rule #${r.id} "${r.name}" uses a policy the Auditor cannot analyse`,
          why: `This rule has a policy other than a simple threshold, so the Auditor cannot tell which signer sets satisfy it. It is treated as bypassable until proven otherwise.`,
          fix: { description: `Review the policy contract by hand, or replace it with a threshold the Auditor can read.` },
        });
      }
      if (sat.mode === "needs-pq" && r.validUntil !== null) {
        add({
          id: "BYP-004", severity: "moderate", ruleId: r.id,
          title: `Rule #${r.id} "${r.name}" carries the ML-DSA requirement but expires at ledger ${r.validUntil}`,
          why: `After that ledger this rule stops matching. Any weaker rule that remains will then be the only way to authorize ${scope(r)}.`,
          fix: { description: `Remove the expiry, or schedule a replacement rule before the ledger passes.` },
        });
      }
    }
    for (const s of r.signers) {
      if (s.kind === "unknown-verifier" && live) {
        add({
          id: "BYP-005", severity: "high", ruleId: r.id,
          title: `Rule #${r.id} has a signer whose verifier is not recognised`,
          why: `The verifier ${short(s.verifier ?? "?")} is not on the Auditor's list of known ML-DSA or classical verifiers, so it is counted as not post-quantum. If it is an ML-DSA verifier, add it to the list; if it can be upgraded, it could change what it accepts.`,
          fix: { description: `Use a stateless, non-upgradable verifier the Auditor recognises.` },
        });
      }
    }
    nodes.push({
      id: r.id, name: r.name,
      contextType: r.type.kind === "CallContract" ? "CallContract" : r.type.kind === "Default" ? "Default" : "CreateContract",
      signers: r.signers.map((s) => ({
        kind: s.kind === "pq" ? "pq" : s.kind === "classical" || s.delegate?.startsWith("G") ? "classical" : "other",
        label: s.delegate ? `delegated ${short(s.delegate)}` : `${s.kind === "pq" ? "ML-DSA" : s.kind === "classical" ? "classical" : "unknown"} ${s.keyDataHex.slice(0, 8)}`,
      })),
      policies: r.policies.map((p) => (p.threshold === null ? short(p.address) : `threshold ${p.threshold}`)),
      expiresAtLedger: r.validUntil,
      requiresPq: live && sat.mode === "needs-pq",
    });
  }

  // BYP-003: is there an unexpiring administrative rule (Default, or CallContract(self)) that includes an ML-DSA signer?
  const adminOk = input.rules.some(
    (r) => r.validUntil === null && r.signers.some(isPq) &&
      (r.type.kind === "Default" || (r.type.kind === "CallContract" && r.type.contract === input.contractId)),
  );
  if (pqExists && !adminOk) {
    add({
      id: "BYP-003", severity: "critical", ruleId: null,
      title: "No unexpiring administrative rule includes an ML-DSA signer",
      why: `Changes to the account are authorized by a Default rule or a rule for the account itself. None of these lasts and includes an ML-DSA signer, so signer changes and upgrades are not protected by ML-DSA, and if the weaker rules go away nothing could change the account again.`,
      fix: { description: `Add an unexpiring Default rule that includes the ML-DSA signer before removing or changing any other rule.` },
    });
  }
  if (!pqExists) {
    add({
      id: "INFO-002", severity: "info", ruleId: null,
      title: "No ML-DSA signer is registered on this account",
      why: `Nothing here uses post-quantum signatures yet, so there is no bypass to find, but the account is not protected either.`,
      fix: { description: `Add an ML-DSA signer to an administrative rule, then audit again.` },
    });
  }
  if (!input.complete) {
    add({
      id: "INFO-003", severity: "info", ruleId: null,
      title: "Some rules could not be read",
      why: `The Auditor could not decode every rule, so it cannot say that no bypass exists.`,
    });
  }

  findings.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || a.id.localeCompare(b.id) || (a.ruleId ?? -1) - (b.ruleId ?? -1));
  const blocking = findings.some((f) => f.severity === "critical" || f.severity === "high");
  const protectedVerdict = input.complete && pqExists && adminOk && !bypassSeen && !blocking;

  return {
    contractId: input.contractId, network: input.network, protected: protectedVerdict, rules: nodes, findings,
    caveats: [
      "Checks rule structure only: which signer sets can satisfy each rule. It does not review verifier or policy contract code.",
      "Policies other than a simple threshold are treated as bypassable.",
      "Only OpenZeppelin smart accounts v0.8.0 and later are supported.",
      "The transaction source and fee payer still sign with Ed25519 until SDF Stage 2. This is not a prediction of when quantum attacks arrive.",
      "\"No bypass found\" means none was found by these rules, not that the account is secure.",
    ],
  };
}

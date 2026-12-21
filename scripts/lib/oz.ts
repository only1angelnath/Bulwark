/** Script helpers. The reader itself lives in packages/core/src/oz-reader.ts. */
import type { DecodedRule, VerifierAllowlist } from "../../packages/core/src/oz-reader.js";

export { decodeRule, readRules, simView } from "../../packages/core/src/oz-reader.js";
export type { DecodedRule, DecodedSigner, RuleType, VerifierAllowlist } from "../../packages/core/src/oz-reader.js";

export const allowlistFromEnv = (): VerifierAllowlist => ({
  pq: new Set((process.env.PQ_VERIFIERS ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
  classical: new Set((process.env.CLASSICAL_VERIFIERS ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
});

/** Preliminary single-rule check for the probe output, not the Auditor. */
export function preliminaryVerdict(r: DecodedRule): "pq-required" | "NO-PQ-REQUIRED (possible bypass)" | "policy: unanalysed" {
  if (r.policies.length > 0) return "policy: unanalysed";
  return r.signers.some((s) => s.kind === "pq") ? "pq-required" : "NO-PQ-REQUIRED (possible bypass)";
}

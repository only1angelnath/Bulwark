import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ViewError, auditWith, type View } from "./oz-reader.js";
import { TESTNET_AUDIT_CONFIG as cfg } from "./testnet.js";

const ACCOUNT = "CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO";
const [PQ] = cfg.verifiers.pq;
const [ED] = cfg.verifiers.classical;
const [THR] = cfg.thresholdPolicies;
const key = new Uint8Array(32).fill(1);
const ed = ["External", ED, key];
const pq = ["External", PQ, key];
const raw = (id: number, signers: unknown[], policies: unknown[] = []) => ({
  id, name: "r", context_type: ["Default"], signers, signer_ids: signers.map((_, i) => i),
  policies, policy_ids: policies.map((_, i) => i), valid_until: null,
});

function fake(rules: Record<number, object>, count = Object.keys(rules).length, threshold?: number): View {
  return async (_contract, fn, args) => {
    if (fn === "get_context_rules_count") return count;
    if (fn === "get_threshold") {
      if (threshold === undefined) throw new ViewError("no threshold");
      return threshold;
    }
    const found = rules[Number(args[0]!.value)];
    if (!found) throw new ViewError("no rule");
    return found;
  };
}
const audit = (view: View) => auditWith(view, ACCOUNT, cfg, "testnet", 100);
const ids = async (view: View) => (await audit(view)).findings.map((f) => f.id);

describe("oz reader", () => {
  it("reads rules across an id gap", async () => {
    const r = await audit(fake({ 0: raw(0, [ed, pq]), 3: raw(3, [ed, pq]) }));
    expect(r.rules.map((n) => n.id)).toEqual([0, 3]);
    expect(r.protected).toBe(true);
  });
  it("applies the threshold read from a known policy", async () => {
    expect(await ids(fake({ 0: raw(0, [ed, ed, pq], [THR]) }, 1, 2))).toEqual(["BYP-002"]);
    expect(await ids(fake({ 0: raw(0, [ed, ed, pq], [THR]) }, 1, 3))).toEqual([]);
  });
  it("treats an unknown policy, or an unreadable threshold, as unanalysed", async () => {
    expect(await ids(fake({ 0: raw(0, [ed, pq], [ACCOUNT]) }, 1, 2))).toEqual(["POL-001"]);
    expect(await ids(fake({ 0: raw(0, [ed, pq], [THR]) }))).toEqual(["POL-001"]);
  });
  it("is never protected when a rule is missing", async () => {
    const r = await audit(fake({ 0: raw(0, [ed, pq]) }, 2));
    expect(r.protected).toBe(false);
    expect(r.findings.map((f) => f.id)).toEqual(["INFO-003"]);
  });
  it("returns INFO-001 for a contract without context rules", async () => {
    expect(await ids(async () => { throw new ViewError("no such function"); })).toEqual(["INFO-001"]);
  });
  it("does not turn a network error into a verdict", async () => {
    await expect(audit(async () => { throw new Error("ENOTFOUND"); })).rejects.toThrow("ENOTFOUND");
  });
});

describe("testnet config", () => {
  const load = (name: string) => JSON.parse(readFileSync(new URL(`../../../deployments/${name}`, import.meta.url), "utf8"));
  it("matches the deployment files", () => {
    expect([...cfg.verifiers.pq]).toEqual([load("testnet-verifier.json").mldsa65Verifier]);
    expect([...cfg.verifiers.classical]).toEqual([load("testnet-oz.json").ed25519Verifier]);
    expect([...cfg.thresholdPolicies]).toEqual([load("testnet-oz.json").simpleThresholdPolicy]);
  });
});

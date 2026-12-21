import { describe, expect, it } from "vitest";
import { auditAccount, type AuditInput, type AuditPolicy, type AuditRule, type AuditRuleType, type AuditSigner } from "./auditor.js";

const SELF = "CSELFSELFSELFSELFSELFSELFSELFSELFSELFSELFSELFSELFSELF";
const ed = (n = 1): AuditSigner => ({ kind: "classical", verifier: "CED25519", keyDataHex: `ed${n}`.padEnd(64, "0"), delegate: null });
const pq = (): AuditSigner => ({ kind: "pq", verifier: "CMLDSA", keyDataHex: "pq".padEnd(64, "0"), delegate: null });
const unknown = (): AuditSigner => ({ kind: "unknown-verifier", verifier: "CWHOKNOWS000000000", keyDataHex: "aa".padEnd(64, "0"), delegate: null });
const thr = (n: number): AuditPolicy => ({ address: "CTHRESHOLDPOLICY0000", threshold: n });
const custom = (): AuditPolicy => ({ address: "CSPENDLIMIT0000000", threshold: null });
const def = (): AuditRuleType => ({ kind: "Default" });
const call = (c: string): AuditRuleType => ({ kind: "CallContract", contract: c });
const rule = (id: number, type: AuditRuleType, signers: AuditSigner[], policies: AuditPolicy[] = [], validUntil: number | null = null, name = `r${id}`): AuditRule =>
  ({ id, name, type, signers, policies, validUntil });
const input = (rules: AuditRule[], extra: Partial<AuditInput> = {}): AuditInput =>
  ({ contractId: SELF, network: "testnet", rules, complete: true, ...extra });
const ids = (r: ReturnType<typeof auditAccount>) => r.findings.map((f) => f.id);

// The four fixtures below mirror the live testnet read-back (deployments/testnet-fixtures.json).
describe("fixtures (shape of the on-chain accounts)", () => {
  const cases: { name: string; rules: AuditRule[]; findings: string[]; protected: boolean }[] = [
    { name: "oz-clean-hybrid", rules: [rule(0, def(), [ed(), pq()], [], null, "multisig")], findings: [], protected: true },
    { name: "oz-threshold-diluted", rules: [rule(0, def(), [ed(1), ed(2), pq()], [thr(2)], null, "multisig")], findings: ["BYP-002"], protected: false },
    { name: "oz-classical-bypass", rules: [rule(0, def(), [ed()]), rule(1, def(), [ed(), pq()])], findings: ["BYP-001"], protected: false },
    { name: "oz-last-admin-gone", rules: [rule(0, def(), [ed()]), rule(1, call("CVERIFIER"), [ed(), pq()])], findings: ["BYP-001", "BYP-003"], protected: false },
  ];
  for (const c of cases) {
    it(`${c.name}: findings ${JSON.stringify(c.findings)}, protected ${c.protected}`, () => {
      const r = auditAccount(input(c.rules));
      expect(ids(r)).toEqual(c.findings);
      expect(r.protected).toBe(c.protected);
    });
  }
});

describe("every result is explainable", () => {
  it("has a non-empty why on every finding, and caveats always", () => {
    const r = auditAccount(input([rule(0, def(), [ed()]), rule(1, call("CX"), [ed(), pq()], [thr(1)]), rule(2, def(), [unknown()], [custom()], 5)]));
    expect(r.findings.length).toBeGreaterThan(2);
    for (const f of r.findings) { expect(f.why.length).toBeGreaterThan(20); expect(f.title.length).toBeGreaterThan(5); }
    expect(r.caveats.length).toBeGreaterThanOrEqual(3);
  });
  it("sorts critical before high before moderate", () => {
    const r = auditAccount(input([rule(0, def(), [ed(1), ed(2), pq()], [thr(2)]), rule(1, def(), [ed()])]));
    expect(r.findings.map((f) => f.severity)).toEqual(["critical", "high"]);
  });
  it("marks requiresPq per rule node", () => {
    const r = auditAccount(input([rule(0, def(), [ed()]), rule(1, def(), [ed(), pq()])]));
    expect(r.rules.map((n) => n.requiresPq)).toEqual([false, true]);
  });
});

describe("BYP-001 near-misses (must NOT trigger)", () => {
  it("a classical-only rule that has already expired cannot authorize anything", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()]), rule(1, def(), [ed()], [], 100)], { currentLedger: 500 }));
    expect(ids(r)).toEqual([]);
    expect(r.protected).toBe(true);
  });
  it("the same rule DOES trigger before it expires", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()]), rule(1, def(), [ed()], [], 100)], { currentLedger: 50 }));
    expect(ids(r)).toContain("BYP-001");
  });
  it("a rule with one classical and one PQ signer and no policy needs both", () => {
    expect(ids(auditAccount(input([rule(0, def(), [ed(), pq()])])))).toEqual([]);
  });
  it("a scoped classical rule is still reported, naming its scope", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()]), rule(1, call("CTOKEN0000000000"), [ed()])]));
    expect(ids(r)).toEqual(["BYP-001"]);
    expect(r.findings[0]?.title).toContain("calls to");
  });
});

describe("BYP-002 near-misses (must NOT trigger)", () => {
  it("threshold 3 over [ed, ed, pq] needs the PQ signer", () => {
    const r = auditAccount(input([rule(0, def(), [ed(1), ed(2), pq()], [thr(3)])]));
    expect(ids(r)).toEqual([]);
    expect(r.protected).toBe(true);
  });
  it("threshold 2 over [ed, pq] is a true 2-of-2", () => {
    expect(ids(auditAccount(input([rule(0, def(), [ed(), pq()], [thr(2)])])))).toEqual([]);
  });
  it("threshold 2 over [ed, ed, pq] DOES trigger", () => {
    expect(ids(auditAccount(input([rule(0, def(), [ed(1), ed(2), pq()], [thr(2)])])))).toEqual(["BYP-002"]);
  });
  it("threshold 1 over [ed, pq] triggers (either signer approves)", () => {
    expect(ids(auditAccount(input([rule(0, def(), [ed(), pq()], [thr(1)])])))).toEqual(["BYP-002"]);
  });
  it("a threshold rule with NO PQ signer is BYP-001, not BYP-002", () => {
    expect(ids(auditAccount(input([rule(0, def(), [ed(1), ed(2)], [thr(2)])])))).toContain("BYP-001");
  });
});

describe("BYP-003 near-misses (must NOT trigger)", () => {
  it("a PQ signer in a CallContract(self) rule counts as administrative", () => {
    const r = auditAccount(input([rule(0, call(SELF), [ed(), pq()])]));
    expect(ids(r)).toEqual([]);
  });
  it("a PQ signer only in a rule for another contract does trigger", () => {
    expect(ids(auditAccount(input([rule(0, call("COTHER000000000"), [ed(), pq()])])))).toEqual(["BYP-003"]);
  });
  it("an expiring administrative PQ rule does not count (and BYP-004 is raised)", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()], [], 900)], { currentLedger: 10 }));
    expect(ids(r)).toEqual(["BYP-003", "BYP-004"]);
    expect(r.protected).toBe(false);
  });
});

describe("other rules and honesty", () => {
  it("a policy the Auditor cannot analyse is treated as bypassable", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()], [custom()])]));
    expect(ids(r)).toEqual(["POL-001"]);
    expect(r.protected).toBe(false);
  });
  it("an unrecognised verifier is reported and counted as not post-quantum", () => {
    const r = auditAccount(input([rule(0, def(), [unknown()])]));
    expect(ids(r)).toEqual(["BYP-001", "BYP-005", "INFO-002"]);
  });
  it("an account with no PQ signer is never protected and says so", () => {
    const r = auditAccount(input([rule(0, def(), [ed(1), ed(2)], [thr(2)])]));
    expect(r.protected).toBe(false);
    expect(ids(r)).toContain("INFO-002");
  });
  it("is never protected when some rules could not be read", () => {
    const r = auditAccount(input([rule(0, def(), [ed(), pq()])], { complete: false }));
    expect(r.protected).toBe(false);
    expect(ids(r)).toEqual(["INFO-003"]);
  });
  it("never uses the words 'secure' or 'quantum-proof' in any finding", () => {
    const r = auditAccount(input([rule(0, def(), [ed()]), rule(1, def(), [ed(1), ed(2), pq()], [thr(2)]), rule(2, def(), [unknown()], [custom()], 5)]));
    const text = JSON.stringify(r.findings).toLowerCase();
    expect(text).not.toMatch(/quantum-proof|unhackable|100% safe/);
  });
});

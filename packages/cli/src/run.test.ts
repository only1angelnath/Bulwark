import { AccountNotFoundError, NotAVaultError, type AuditResult, type MigrationPlan, type ScanResult, type VaultStatus } from "@bulwark/core";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { run, type Deps } from "./run.js";

const G = Keypair.random().publicKey();
const C = StrKey.encodeContract(Buffer.alloc(32, 7));

const scan: ScanResult = {
  address: G, kind: "classic", network: "testnet", score: 35, band: "low",
  factors: [{ id: "single-ed25519-signer", severity: "high", points: 35, title: "One key", why: "One key controls it.", evidence: ["weight 1"] }],
  assets: [], migration: { feasible: true, estimatedFeeXlm: "2.23", blockers: [] }, scannedAtLedger: 10, caveats: ["Testnet only."],
};
const audit: AuditResult = {
  contractId: C, network: "testnet", protected: false, scannedAtLedger: 11, caveats: ["Verifier code not reviewed."],
  rules: [{ id: 0, name: "evil\u001b[2Jname", contextType: "Default", signers: [], policies: [], expiresAtLedger: null, requiresPq: false }],
  findings: [{ id: "BYP-001", severity: "critical", ruleId: 0, title: "Bypass", why: "No ML-DSA needed." }],
};
const status: VaultStatus = {
  contractId: C, scannedAtLedger: 12, phase: "Hybrid", counts: { classical: 1, pq: 1 }, canary: null, pending: null,
  signers: [{ id: "ab".repeat(32), alg: "ml-dsa-65", addedLedger: 3 }], nextAction: "Add a spare.",
};
const plan: MigrationPlan = {
  from: G, vault: C, network: "testnet", target: "Strict", scannedAtLedger: 13, blockers: [], warnings: ["Testnet only."],
  steps: [{ index: 1, kind: "deploy-vault", title: "Deploy your Guard Vault", description: "Creates the vault.", signer: "classic-wallet", unsignedXdr: "AAAA", estimatedFeeXlm: "0.1000", irreversible: false, done: false }],
};
const unused = { plan: async () => plan, readText: () => "00".repeat(1952) };
const deps: Deps = { scan: async () => scan, audit: async () => audit, status: async () => status, ...unused };
const failing = (e: Error): Deps => ({ ...unused, scan: () => Promise.reject(e), audit: () => Promise.reject(e), status: () => Promise.reject(e), plan: () => Promise.reject(e) });

describe("bulwark cli", () => {
  it("prints the score, factors and caveats", async () => {
    const r = await run(["scan", G], deps);
    expect(r.code).toBe(0);
    expect(r.out).toContain("35/100 (low)");
    expect(r.out).toContain("single-ed25519-signer");
    expect(r.out).toContain("Testnet only.");
  });
  it("exits 1 when the account is not protected, 0 when it is", async () => {
    expect((await run(["audit", C], deps)).code).toBe(1);
    const ok = await run(["audit", C], { ...deps, audit: async () => ({ ...audit, protected: true, findings: [] }) });
    expect(ok.code).toBe(0);
    expect(ok.out).toContain("NO BYPASS FOUND");
  });
  it("strips terminal control characters that came from the chain", async () => {
    const r = await run(["audit", C], deps);
    expect(r.out).not.toContain("\u001b");
    expect(r.out).toContain("evil?[2Jname");
  });
  it("shows the vault phase and signers", async () => {
    const r = await run(["status", C], deps);
    expect(r.out).toContain("[Hybrid]");
    expect(r.out).toContain("ml-dsa-65");
  });
  it("prints the plan with the next unsigned transaction, and exits 1 when blocked", async () => {
    const r = await run(["plan", G, "--pq-key", "key.hex"], deps);
    expect(r.code).toBe(0);
    expect(r.out).toContain("[next] Deploy your Guard Vault");
    expect(r.out).toContain("AAAA");
    const blocked = await run(["plan", G], { ...deps, plan: async () => ({ ...plan, steps: [], blockers: ["sponsorships"] }) });
    expect(blocked.code).toBe(1);
  });
  it("refuses a key file that is not an ML-DSA-65 public key", async () => {
    const r = await run(["plan", G, "--pq-key", "seed.hex"], { ...deps, readText: () => "ab".repeat(32) });
    expect(r).toMatchObject({ code: 2, out: "" });
    expect(r.err).toContain("public key");
  });
  it("prints raw JSON with --json", async () => {
    expect(JSON.parse((await run(["scan", G, "--json"], deps)).out)).toEqual(scan);
  });
  it("rejects bad input without reading the chain", async () => {
    const never = failing(new Error("should not be called"));
    for (const argv of [["scan", C], ["audit", G], ["status", "nope"], ["scan"], ["plan", C], ["plan", G, "--pq-key"], ["frobnicate"], []]) {
      const r = await run(argv, never);
      expect(r.code).toBe(2);
      expect(r.err).not.toContain("should not be called");
    }
  });
  it("maps known errors and never turns a failed read into a verdict", async () => {
    expect((await run(["scan", G], failing(new AccountNotFoundError()))).err).toContain("does not exist");
    expect((await run(["status", C], failing(new NotAVaultError()))).err).toContain("Guard Vault");
    const down = await run(["audit", C], failing(new Error("fetch failed")));
    expect(down).toMatchObject({ code: 2, out: "" });
    expect(down.err).toContain("Could not read the chain");
  });
});

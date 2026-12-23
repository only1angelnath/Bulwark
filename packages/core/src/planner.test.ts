import { readFileSync } from "node:fs";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { parsePlanRequest, planMigration, signerId, vaultAddress, type PlanChain } from "./planner.js";
import type { ClassicAccount } from "./scanner.js";
import { GUARD_VAULT_WASM_HASH } from "./testnet.js";
import type { Phase, VaultStatus } from "./types.js";

const from = Keypair.random().publicKey();
const main = Buffer.alloc(1952, 1);
const spare = Buffer.alloc(1952, 2);
const ownerId = signerId(0, Buffer.from(StrKey.decodeEd25519PublicKey(from)));
const usdc = Keypair.random().publicKey();

const account: ClassicAccount = {
  address: from, thresholds: { low: 0, med: 0, high: 0 }, signers: [{ key: from, weight: 1, type: "ed25519_public_key" }],
  balances: [
    { code: "XLM", issuer: null, balance: "100.0000000", authorized: true, clawback: false, liquidityPool: false },
    { code: "USDC", issuer: usdc, balance: "5.0000000", authorized: true, clawback: true, liquidityPool: false },
  ],
  issuers: {}, sponsorships: 0, subentries: 1, issuersSkipped: 0,
};

const vault = (phase: Phase, pq: Buffer[], over: Partial<VaultStatus> = {}): VaultStatus => ({
  contractId: vaultAddress(from), scannedAtLedger: 1, phase, counts: { classical: 1, pq: pq.length }, canary: null, pending: null, nextAction: "",
  signers: [{ id: ownerId, alg: "ed25519", addedLedger: 1 }, ...pq.map((k) => ({ id: signerId(2, k), alg: "ml-dsa-65" as const, addedLedger: 2 }))],
  ...over,
});

const chain = (status: VaultStatus | null, over: Partial<PlanChain> = {}, acct = account) => {
  let built = 0;
  const c: PlanChain = {
    account: async () => acct, ledger: async () => 500, wasmHash: async () => (status ? GUARD_VAULT_WASM_HASH : null),
    vaultStatus: async () => status!, exists: async () => true,
    prepare: async () => (built++, { xdr: "XDR", feeXlm: "0.5000" }), ...over,
  };
  return { c, built: () => built };
};
const req = (over: Record<string, unknown> = {}) => parsePlanRequest({ from, pqPublicKey: main.toString("hex"), sparePqPublicKey: spare.toString("base64"), ...over });
const next = (p: Awaited<ReturnType<typeof planMigration>>) => p.steps.find((s) => !s.done)!;

describe("planMigration", () => {
  it("orders the steps with funds moving last, and builds only the next one", async () => {
    const t = chain(null);
    const p = await planMigration(t.c, req());
    expect(p.steps.map((s) => s.kind)).toEqual(["deploy-vault", "add-pq-signer", "add-pq-signer", "record-canary", "record-canary", "begin-tighten", "finalize-tighten", "transfer-asset", "transfer-asset"]);
    expect(p.steps.map((s) => s.unsignedXdr)).toEqual(["XDR", null, null, null, null, null, null, null, null]);
    expect(t.built()).toBe(1);
    expect(p.vault).toBe(vaultAddress(from));
  });
  it("keeps the reserve and the fee buffer in XLM", async () => {
    const p = await planMigration(chain(null).c, req());
    // 100 - (2 + 1 subentry) * 0.5 - 10 kept
    expect(p.steps.find((s) => s.asset === "XLM")!.title).toContain("Move 88.5000000 XLM");
    expect(p.warnings.join(" ")).toContain("clawback");
  });
  it("canaries the spare first, then the main key", async () => {
    const p = await planMigration(chain(vault("PqAdded", [main, spare])).c, req());
    expect(next(p).title).toContain("spare");
    const q = await planMigration(chain(vault("CanaryOk", [main, spare], { canary: { ledger: 3, signerId: signerId(2, spare) } })).c, req());
    expect(next(q).title).toContain("main");
    expect(next(q).signer).toBe("vault-pq");
  });
  it("does not build finalize while the timelock runs", async () => {
    const status = vault("CanaryOk", [main, spare], { canary: { ledger: 3, signerId: signerId(2, main) }, pending: { target: "Strict", executableAtLedger: 510, ledgersRemaining: 10 } });
    const t = chain(status);
    const p = await planMigration(t.c, req());
    expect(next(p)).toMatchObject({ kind: "finalize-tighten", unsignedXdr: null });
    expect(p.warnings[0]).toContain("10 ledger");
    expect(t.built()).toBe(0);
  });
  it("moves funds only once the vault reached the target", async () => {
    const p = await planMigration(chain(vault("Strict", [main, spare])).c, req({ assets: ["XLM"] }));
    expect(next(p)).toMatchObject({ kind: "transfer-asset", asset: "XLM", unsignedXdr: "XDR", signer: "classic-wallet" });
  });
  it("creates a missing token contract before any transfer", async () => {
    const p = await planMigration(chain(vault("Strict", [main, spare]), { exists: async () => false }).c, req({ assets: [`USDC:${usdc}`] }));
    expect(next(p).title).toContain("Set up the token contract");
  });
  it("says plainly that Hybrid does not protect funds, and warns on a missing spare in Strict", async () => {
    expect((await planMigration(chain(null).c, req({ target: "Hybrid" }))).warnings.join(" ")).toContain("does not protect your funds");
    expect((await planMigration(chain(null).c, req({ sparePqPublicKey: undefined }))).warnings.join(" ")).toContain("No spare");
  });
  it("stops on a vault holding a key you did not provide, or running other code", async () => {
    const stranger = await planMigration(chain(vault("Strict", [main, Buffer.alloc(1952, 9)])).c, req());
    expect(stranger.steps).toEqual([]);
    expect(stranger.blockers[0]).toContain("did not provide");
    const other = await planMigration(chain(null, { wasmHash: async () => "00".repeat(32) }).c, req());
    expect(other.steps).toEqual([]);
  });
  it("blocks multisig and sponsorships", async () => {
    const multi = { ...account, thresholds: { low: 2, med: 2, high: 2 }, sponsorships: 1 };
    const p = await planMigration(chain(null, {}, multi).c, req());
    expect(p.blockers).toHaveLength(2);
  });
});

describe("parsePlanRequest", () => {
  it("refuses unknown fields, seeds and bad values", () => {
    for (const bad of [{ seed: "x" }, { pqPublicKey: "ab".repeat(32) }, { target: "PqOnly" }, { keepXlm: 0 }, { algorithm: "ml-dsa-44" }, { sparePqPublicKey: main.toString("hex") }]) {
      expect(() => req(bad)).toThrow();
    }
  });
  it("uses the wasm hash of the deployed vault", () => {
    const d = JSON.parse(readFileSync(new URL("../../../deployments/testnet.json", import.meta.url), "utf8"));
    expect(GUARD_VAULT_WASM_HASH).toBe(d.wasmSha256);
  });
});

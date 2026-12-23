import { AccountNotFoundError, NotAVaultError, type ScanResult, type VaultStatus } from "@bulwark/core";
import { describe, expect, it } from "vitest";
import { createApp, type Deps } from "./app.js";

const C = "CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO";
const G = "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const audit = { contractId: C, network: "testnet" as const, scannedAtLedger: 1, protected: true, rules: [], findings: [], caveats: ["c"] };
const vault: VaultStatus = { contractId: C, scannedAtLedger: 1, phase: "Hybrid", counts: { classical: 1, pq: 2 }, canary: null, pending: null, signers: [], nextAction: "x" };
const scan: ScanResult = {
  address: G, kind: "classic", network: "testnet", score: 35, band: "low", factors: [], assets: [],
  migration: { feasible: true, estimatedFeeXlm: "2.23", blockers: [] }, scannedAtLedger: 1, caveats: ["c"],
};
const deps = (over: Partial<Deps> = {}): Deps => ({ audit: async () => audit, vaultStatus: async () => vault, scan: async () => scan, plan: boom, ...over });
const boom = async () => { throw new Error("must not be called"); };

describe("POST /migrate/plan", () => {
  const post = (body: string, over: Partial<Deps> = {}) => createApp(deps(over)).request("/migrate/plan", { method: "POST", body });
  const ok = { from: G, vault: C, network: "testnet" as const, target: "Strict" as const, scannedAtLedger: 1, steps: [], warnings: [], blockers: [] };
  it("returns the plan", async () => {
    const res = await post(JSON.stringify({ from: G }), { plan: async () => ok });
    expect(await res.json()).toEqual(ok);
  });
  it("refuses bad bodies and anything that looks like a seed, without reading the chain", async () => {
    for (const body of ["nope", "{}", JSON.stringify({ from: G, seed: "ab".repeat(32) }), JSON.stringify({ from: G, pqPublicKey: "ab".repeat(32) })]) {
      const res = await post(body);
      expect(res.status).toBe(400);
    }
  });
});

describe.each([["audit", `/audit/${C}`, audit], ["vault status", `/vault/${C}/status`, vault], ["scan", `/scan/${G}`, scan]] as const)("GET %s", (_name, path, body) => {
  it("returns the result and caches it", async () => {
    let calls = 0;
    const read = async () => (calls++, body);
    const app = createApp(deps({ audit: read as Deps["audit"], vaultStatus: read as Deps["vaultStatus"], scan: read as Deps["scan"] }));
    expect(await (await app.request(path)).json()).toEqual(body);
    await app.request(path);
    expect(calls).toBe(1);
  });
  it("rejects a bad address and mainnet without reading the chain", async () => {
    const app = createApp(deps({ audit: boom, vaultStatus: boom, scan: boom }));
    const bad = path.replace(C, "GABC").replace(G, "GABC");
    for (const p of [bad, `${path}?network=mainnet`]) expect((await app.request(p)).status).toBe(400);
  });
  it("maps a chain failure to the error envelope", async () => {
    const down = async () => { throw new Error("ENOTFOUND"); };
    const res = await createApp(deps({ audit: down, vaultStatus: down, scan: down })).request(path);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("RPC_UNAVAILABLE");
  });
});

describe("specific errors", () => {
  const code = async (res: Response) => ((await res.json()) as { error: { code: string } }).error.code;
  it("vault status: 404 NOT_A_VAULT", async () => {
    const res = await createApp(deps({ vaultStatus: async () => { throw new NotAVaultError("no"); } })).request(`/vault/${C}/status`);
    expect([res.status, await code(res)]).toEqual([404, "NOT_A_VAULT"]);
  });
  it("scan: 404 ACCOUNT_NOT_FOUND", async () => {
    const res = await createApp(deps({ scan: async () => { throw new AccountNotFoundError("no"); } })).request(`/scan/${G}`);
    expect([res.status, await code(res)]).toEqual([404, "ACCOUNT_NOT_FOUND"]);
  });
  it("scan: a contract address points to the Auditor", async () => {
    const res = await createApp(deps({ scan: boom })).request(`/scan/${C}`);
    expect([res.status, await code(res)]).toEqual([400, "UNSUPPORTED_ADDRESS"]);
  });
});

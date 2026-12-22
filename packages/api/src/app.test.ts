import { NotAVaultError, type VaultStatus } from "@bulwark/core";
import { describe, expect, it } from "vitest";
import { createApp, type Deps } from "./app.js";

const ID = "CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO";
const audit = { contractId: ID, network: "testnet" as const, scannedAtLedger: 1, protected: true, rules: [], findings: [], caveats: ["c"] };
const vault: VaultStatus = {
  contractId: ID, scannedAtLedger: 1, phase: "Hybrid", counts: { classical: 1, pq: 2 }, canary: null, pending: null, signers: [], nextAction: "x",
};
const deps = (over: Partial<Deps> = {}): Deps => ({ audit: async () => audit, vaultStatus: async () => vault, ...over });
const boom = async () => { throw new Error("must not be called"); };

describe.each([["audit", `/audit/${ID}`, audit], ["vault status", `/vault/${ID}/status`, vault]] as const)("GET %s", (_name, path, body) => {
  it("returns the result and caches it", async () => {
    let calls = 0;
    const read = async () => (calls++, body);
    const app = createApp(deps({ audit: read as Deps["audit"], vaultStatus: read as Deps["vaultStatus"] }));
    expect(await (await app.request(path)).json()).toEqual(body);
    await app.request(path);
    expect(calls).toBe(1);
  });
  it("rejects a bad address and mainnet without reading the chain", async () => {
    const app = createApp(deps({ audit: boom, vaultStatus: boom }));
    const bad = path.replace(ID, "GABC");
    for (const p of [bad, `${path}${path.includes("?") ? "&" : "?"}network=mainnet`]) expect((await app.request(p)).status).toBe(400);
  });
  it("maps a chain failure to the error envelope", async () => {
    const down = async () => { throw new Error("ENOTFOUND"); };
    const res = await createApp(deps({ audit: down, vaultStatus: down })).request(path);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("RPC_UNAVAILABLE");
  });
});

describe("GET vault status, not a vault", () => {
  it("returns 404 NOT_A_VAULT", async () => {
    const res = await createApp(deps({ vaultStatus: async () => { throw new NotAVaultError("no"); } })).request(`/vault/${ID}/status`);
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("NOT_A_VAULT");
  });
});

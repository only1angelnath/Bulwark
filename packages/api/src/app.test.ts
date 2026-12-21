import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

const ID = "CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO";
const ok = { contractId: ID, network: "testnet" as const, scannedAtLedger: 1, protected: true, rules: [], findings: [], caveats: ["c"] };

describe("GET /audit/:contractId", () => {
  it("returns the result and caches it", async () => {
    let calls = 0;
    const app = createApp({ audit: async () => (calls++, ok) });
    expect(await (await app.request(`/audit/${ID}`)).json()).toEqual(ok);
    await app.request(`/audit/${ID}`);
    expect(calls).toBe(1);
  });
  it("rejects a bad address and mainnet without reading the chain", async () => {
    const app = createApp({ audit: async () => { throw new Error("must not be called"); } });
    for (const path of ["/audit/GABC", `/audit/${ID}?network=mainnet`]) expect((await app.request(path)).status).toBe(400);
  });
  it("maps a chain failure to the error envelope", async () => {
    const app = createApp({ audit: async () => { throw new Error("ENOTFOUND"); } });
    const res = await app.request(`/audit/${ID}`);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("RPC_UNAVAILABLE");
  });
});

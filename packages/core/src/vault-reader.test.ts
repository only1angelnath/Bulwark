import { readFileSync } from "node:fs";
import { scValToNative } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { ViewError, type View } from "./oz-reader.js";
import { NotAVaultError, readVaultStatusWith } from "./vault-reader.js";

const VAULT = "CAZEAHXXLJHEAM2JK5MNPUIW4ZNPBZF64LUY2YOXK7FSMMEKCSAEXCJZ";
const id = (n: number) => new Uint8Array(32).fill(n);
const SIGNERS: Record<number, { alg: string[]; added_ledger: number }> = {
  1: { alg: ["Ed25519"], added_ledger: 100 }, 2: { alg: ["MlDsa65"], added_ledger: 120 }, 3: { alg: ["MlDsa65"], added_ledger: 200 },
};
function vault(over: Record<string, unknown> = {}): View {
  const state: Record<string, unknown> = {
    phase: ["Hybrid"], counts: { classical: 1, pq: 2 }, canary: { ledger: 130, signer_id: id(2) }, pending: null,
    signer_ids: [id(1), id(2), id(3)], ...over,
  };
  return async (_c, fn, args) => {
    if (fn === "signer") return SIGNERS[(scValToNative(args[0]!) as Uint8Array)[0]!];
    if (!(fn in state)) throw new ViewError("no such function");
    return state[fn];
  };
}
const status = (view: View, ledger = 1000) => readVaultStatusWith(view, VAULT, ledger);

describe("vault status", () => {
  it("reads a Hybrid vault", async () => {
    const s = await status(vault());
    expect(s).toMatchObject({ phase: "Hybrid", counts: { classical: 1, pq: 2 }, pending: null, scannedAtLedger: 1000 });
    expect(s.signers.map((x) => x.alg)).toEqual(["ed25519", "ml-dsa-65", "ml-dsa-65"]);
    expect(s.signers[0]!.id).toBe("01".repeat(32));
    expect(s.canary).toEqual({ ledger: 130, signerId: "02".repeat(32) });
  });
  it("reports a pending tightening with the ledgers remaining", async () => {
    const s = await status(vault({ phase: ["CanaryOk"], pending: { target: ["Hybrid"], executable_at: 1020 } }));
    expect(s.pending).toEqual({ target: "Hybrid", executableAtLedger: 1020, ledgersRemaining: 20 });
    expect(s.nextAction).toContain("20 ledgers");
    const done = await status(vault({ phase: ["CanaryOk"], pending: { target: ["Hybrid"], executable_at: 900 } }));
    expect(done.pending!.ledgersRemaining).toBe(0);
    expect(done.nextAction).toContain("Finalize");
  });
  it("handles a vault with no canary yet", async () => {
    const s = await status(vault({ phase: ["PqAdded"], canary: null, counts: { classical: 1, pq: 1 }, signer_ids: [id(1), id(2)] }));
    expect(s.canary).toBeNull();
    expect(s.nextAction).toContain("canary");
  });
  it("says when an address is not a vault, and does not hide network errors", async () => {
    await expect(status(async () => { throw new ViewError("no such function"); })).rejects.toBeInstanceOf(NotAVaultError);
    await expect(status(async () => { throw new Error("ENOTFOUND"); })).rejects.toThrow("ENOTFOUND");
  });
  it("has the same fields as the example the web app was built against", async () => {
    const example = JSON.parse(readFileSync(new URL("../fixtures/vault-status.example.json", import.meta.url), "utf8"));
    const s = await status(vault());
    expect(Object.keys(s).sort()).toEqual(Object.keys(example).sort());
    expect(Object.keys(s.signers[0]!).sort()).toEqual(Object.keys(example.signers[0]).sort());
  });
});

import { describe, expect, it } from "vitest";
import type { VaultStatus } from "./types.js";
import { moveToPqOnly } from "./vault-admin.js";

const vault = (over: object) => ({ phase: "Strict", counts: { classical: 1, pq: 2 }, pending: null, ...over }) as VaultStatus;

describe("moveToPqOnly", () => {
  it("starts, waits, then finishes", async () => {
    const pending = (ledgersRemaining: number) => vault({ pending: { target: "PqOnly", executableAtLedger: 1, ledgersRemaining } });
    const seen = [vault({}), pending(2), pending(0), vault({ phase: "PqOnly" })];
    const calls: string[] = [];
    await moveToPqOnly({ status: async () => seen.shift()!, begin: async () => calls.push("begin"), finalize: async () => calls.push("finalize") }, () => {}, async () => { calls.push("wait"); });
    expect(calls).toEqual(["begin", "wait", "finalize"]);
  });
  it("refuses without a Strict vault and two keys", async () => {
    const run = (s: VaultStatus) => moveToPqOnly({ status: async () => s, begin: async () => { throw new Error("sent"); }, finalize: async () => {} }, () => {});
    await expect(run(vault({ phase: "Hybrid" }))).rejects.toThrow("Strict");
    await expect(run(vault({ counts: { classical: 1, pq: 1 } }))).rejects.toThrow("two");
  });
});

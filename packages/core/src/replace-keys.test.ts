import { describe, expect, it } from "vitest";
import { signerId } from "./planner.js";
import { pqKeyFromSeed, type PqKey } from "./signing.js";
import type { VaultStatus } from "./types.js";
import { replaceKeys } from "./vault-admin.js";

const key = (n: number) => pqKeyFromSeed(new Uint8Array(32).fill(n));
const id = (k: PqKey) => signerId(2, Buffer.from(k.publicKey));
const [oldMain, oldSpare, newMain, newSpare] = [key(1), key(2), key(3), key(4)];

function fake() {
  let ids = [id(oldMain), id(oldSpare)];
  let canary = id(oldMain);
  const calls: string[] = [];
  return {
    calls,
    ids: () => ids,
    chain: {
      status: async () => ({ signers: [{ id: "wallet", alg: "ed25519" }, ...ids.map((i) => ({ id: i, alg: "ml-dsa-65" }))], canary: { signerId: canary } }) as unknown as VaultStatus,
      add: async (k: Uint8Array) => { calls.push("add"); ids.push(signerId(2, Buffer.from(k))); },
      prove: async (k: PqKey) => { calls.push("prove"); canary = id(k); },
      remove: async (gone: string) => { calls.push("remove"); ids = ids.filter((i) => i !== gone); },
    },
  };
}

describe("replaceKeys", () => {
  it("adds and proves the new keys before removing the old ones", async () => {
    const f = fake();
    await replaceKeys(f.chain, { main: newMain, spare: newSpare }, oldMain, () => {});
    expect(f.calls).toEqual(["add", "add", "prove", "remove", "remove"]);
    expect(f.ids()).toEqual([id(newMain), id(newSpare)]);
  });
  it("sends nothing without a key the vault knows", async () => {
    const f = fake();
    await expect(replaceKeys(f.chain, { main: newMain, spare: newSpare }, null, () => {})).rejects.toThrow("current recovery file");
    expect(f.calls).toEqual([]);
  });
});

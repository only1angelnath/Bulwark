import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createKeys, loadKeys } from "./keys.js";
import { run, type Deps } from "./run.js";

const root = mkdtempSync(join(tmpdir(), "bulwark-test-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("key folder", () => {
  it("writes owner-only keys once and reads them back", () => {
    const dir = join(root, "a");
    const address = createKeys(dir);
    expect(loadKeys(dir).wallet.publicKey()).toBe(address);
    expect(statSync(join(dir, "bulwark-testnet-keys.json")).mode & 0o777).toBe(0o600);
    expect(() => createKeys(dir)).toThrow("never overwritten");
  });
  it("refuses a folder inside a git repository", () => {
    mkdirSync(join(root, "repo", ".git"), { recursive: true });
    expect(() => createKeys(join(root, "repo", "keys"))).toThrow("outside any git repository");
  });
});

describe("bulwark migrate", () => {
  const dir = join(root, "b");
  createKeys(dir);
  let migrated = 0;
  const deps = {
    plan: async () => ({ from: "G", vault: "C", network: "testnet", target: "Strict", scannedAtLedger: 1, steps: [], warnings: [], blockers: [] }),
    vault: { keygen: async () => "G", loadKeys, migrate: async () => (migrated++, { plan: { vault: "CVAULT" } }) },
  } as unknown as Deps;

  it("signs nothing without --yes", async () => {
    const r = await run(["migrate", dir], deps);
    expect(r.out).toContain("Nothing was signed");
    expect(migrated).toBe(0);
  });
  it("runs the plan with --yes and never prints a secret", async () => {
    const r = await run(["migrate", dir, "--yes"], deps);
    expect(migrated).toBe(1);
    expect(r.out).toContain("CVAULT");
    expect(r.out + r.err).not.toMatch(/S[A-Z2-7]{55}/);
  });
  it("explains missing keys", async () => {
    expect((await run(["migrate", join(root, "none")], deps)).err).toContain("keygen");
  });
});

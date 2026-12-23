import { describe, expect, it } from "vitest";
import { retryTransient } from "./retry.js";

describe("retryTransient", () => {
  it("returns at once when the call works", async () => {
    let calls = 0;
    expect(await retryTransient(async () => (calls++, "ok"), { baseMs: 1 })).toBe("ok");
    expect(calls).toBe(1);
  });
  it("retries a dropped call and then succeeds", async () => {
    let calls = 0;
    const flaky = async () => { if (++calls < 3) throw new Error("fetch failed"); return "ok"; };
    expect(await retryTransient(flaky, { baseMs: 1 })).toBe("ok");
    expect(calls).toBe(3);
  });
  it("gives up after the last attempt and throws the real error", async () => {
    let calls = 0;
    await expect(retryTransient(async () => { calls++; throw new Error("still down"); }, { attempts: 3, baseMs: 1 })).rejects.toThrow("still down");
    expect(calls).toBe(3);
  });
});

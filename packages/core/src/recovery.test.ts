import { describe, expect, it } from "vitest";
import { createRecovery, openRecovery } from "./recovery.js";

const pass = "correct horse battery";

describe("recovery file", () => {
  it("opens with the right passphrase only, for the right wallet, unchanged", { timeout: 60_000 }, async () => {
    const file = await createRecovery("GWALLET", pass);
    const a = await openRecovery(file, pass, "GWALLET");
    const b = await openRecovery(file, pass, "GWALLET");
    expect(a.main.publicKey).toEqual(b.main.publicKey);
    expect(a.main.publicKey).not.toEqual(a.spare.publicKey);
    await expect(openRecovery(file, "wrong passphrase!", "GWALLET")).rejects.toThrow("Wrong passphrase");
    await expect(openRecovery(file, pass, "GOTHER")).rejects.toThrow("different wallet");
    await expect(openRecovery(file.replace("GWALLET", "GOTHER"), pass, "GOTHER")).rejects.toThrow("Wrong passphrase");
    await expect(openRecovery(file.replace("600000", "1"), pass, "GWALLET")).rejects.toThrow("not accepted");
  });
  it("refuses a short passphrase", async () => {
    await expect(createRecovery("GWALLET", "short")).rejects.toThrow("at least 12");
  });
});

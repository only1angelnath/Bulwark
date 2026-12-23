import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AccountNotFoundError, MEASURED_STEP_FEES_STROOPS, bandOf, fetchClassicAccount, scoreClassicAccount, type ClassicAccount, type ClassicBalance } from "./scanner.js";

const G = "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const ISSUER = "GDJDKMFV4BKCYB7733LGRLRIFM6H3D6KI2NWJYVTDTAWP6CMQWSUDGZN";
const ed = (key: string, weight = 1) => ({ key, weight, type: "ed25519_public_key" });
const xlm: ClassicBalance = { code: "XLM", issuer: null, balance: "100.0000000", authorized: true, clawback: false, liquidityPool: false };
const usd = (over: Partial<ClassicBalance> = {}): ClassicBalance => ({ code: "USD", issuer: ISSUER, balance: "5.0000000", authorized: true, clawback: false, liquidityPool: false, ...over });
const account = (over: Partial<ClassicAccount> = {}): ClassicAccount => ({
  address: G, thresholds: { low: 0, med: 0, high: 0 }, signers: [ed(G)], balances: [xlm], issuers: {}, sponsorships: 0, issuersSkipped: 0, ...over,
});
const scan = (a: ClassicAccount) => scoreClassicAccount(a, 100);
const ids = (a: ClassicAccount) => scan(a).factors.map((f) => f.id);

describe("scanner factors", () => {
  const rows: [string, ClassicAccount, string[], number, string][] = [
    ["single key", account(), ["single-ed25519-signer"], 35, "moderate"],
    ["2-of-3 multisig, all Ed25519", account({ thresholds: { low: 2, med: 2, high: 2 }, signers: [ed("GA1"), ed("GA2"), ed("GA3")] }), ["weak-multisig"], 20, "low"],
    ["extra signers but one key alone meets every threshold", account({ signers: [ed(G, 5), ed("GA2", 1)], thresholds: { low: 1, med: 2, high: 3 } }), ["single-ed25519-signer"], 35, "moderate"],
    ["a locked account (no signer can sign)", account({ signers: [ed(G, 0)] }), [], 0, "info"],
    ["one key can pay, admin needs two", account({ signers: [ed(G), ed("GA2")], thresholds: { low: 1, med: 1, high: 2 } }), ["single-ed25519-signer"], 35, "moderate"],
    ["single key and a clawback asset", account({ balances: [xlm, usd({ clawback: true })] }), ["single-ed25519-signer", "clawback-asset-held"], 40, "moderate"],
    ["single key and an auth-required issuer", account({ balances: [xlm, usd()], issuers: { [ISSUER]: { authRequired: true, authRevocable: true, clawbackEnabled: false } } }), ["single-ed25519-signer", "auth-required-asset-held"], 40, "moderate"],
    ["an asset this account is not authorized to move", account({ balances: [xlm, usd({ authorized: false })] }), ["single-ed25519-signer", "no-migration-path"], 45, "moderate"],
    ["sponsorships", account({ sponsorships: 1 }), ["single-ed25519-signer", "no-migration-path"], 45, "moderate"],
  ];
  it.each(rows)("%s", (_name, a, factorIds, score, band) => {
    const r = scan(a);
    expect(r.factors.map((f) => f.id)).toEqual(factorIds);
    expect(r.score).toBe(score);
    expect(r.band).toBe(band);
  });

  it("does not call a multisig weak when no single key can act alone and a signer is not Ed25519", () => {
    const a = account({ thresholds: { low: 2, med: 2, high: 2 }, signers: [ed("GA1"), { key: "Tabc", weight: 1, type: "sha256_hash" }] });
    expect(ids(a)).toEqual([]);
  });
  it("does not report a clawback factor for a plain asset", () => {
    expect(ids(account({ balances: [xlm, usd()] }))).toEqual(["single-ed25519-signer"]);
  });
  it("marks migration blocked, with the reasons", () => {
    const r = scan(account({ balances: [xlm, usd({ authorized: false })] }));
    expect(r.migration.feasible).toBe(false);
    expect(r.migration.blockers[0]).toContain("USD");
    expect(r.assets.find((x) => x.code === "USD")).toMatchObject({ migratable: false });
    expect(scan(account()).migration).toMatchObject({ feasible: true, blockers: [] });
  });
  it("treats liquidity pool shares as a blocker", () => {
    const pool: ClassicBalance = { code: "POOL:abcdef12", issuer: null, balance: "1", authorized: true, clawback: false, liquidityPool: true };
    expect(scan(account({ balances: [xlm, pool] })).migration.feasible).toBe(false);
  });
  it("every factor explains itself, caveats are always present, and the words stay honest", () => {
    const r = scan(account({ balances: [xlm, usd({ clawback: true, authorized: false })], sponsorships: 2, issuersSkipped: 3 }));
    for (const f of r.factors) { expect(f.why.length).toBeGreaterThan(20); expect(f.evidence.length).toBeGreaterThan(0); }
    expect(r.caveats.length).toBeGreaterThanOrEqual(5);
    expect(r.caveats.join(" ")).toContain("3 more");
    expect(JSON.stringify(r).toLowerCase()).not.toMatch(/quantum-proof|unhackable|\bsafe\b/);
  });
  it("bands follow the documented ranges", () => {
    expect([0, 19, 20, 39, 40, 59, 60, 79, 80, 100].map(bandOf)).toEqual(["info", "info", "low", "low", "moderate", "moderate", "high", "high", "critical", "critical"]);
  });
  it("the fee estimate comes from the measured evidence", () => {
    const rows = JSON.parse(readFileSync(new URL("../../../deployments/testnet-evidence.json", import.meta.url), "utf8")).evidence as { label: string; minResourceFee?: string }[];
    const fee = (n: number) => Number(rows.find((r) => r.label.startsWith(`${n}.`))!.minResourceFee);
    expect(MEASURED_STEP_FEES_STROOPS).toEqual([fee(7), fee(2), fee(3), fee(4)]);
  });
});

describe("horizon reader", () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const horizon = (routes: Record<string, () => Response>) => (async (url: string) => {
    const path = new URL(url).pathname;
    return routes[path]?.() ?? json({}, 404);
  }) as unknown as typeof fetch;
  const acct = (extra: object = {}) => ({
    thresholds: { low_threshold: 0, med_threshold: 0, high_threshold: 0 },
    signers: [{ key: G, weight: 1, type: "ed25519_public_key" }],
    balances: [
      { asset_type: "native", balance: "10.0000000" },
      { asset_type: "credit_alphanum4", asset_code: "USD", asset_issuer: ISSUER, balance: "5.0000000", is_authorized: true, is_clawback_enabled: false },
    ], ...extra,
  });

  it("reads the account and the issuer flags", async () => {
    const f = horizon({
      [`/accounts/${G}`]: () => json(acct()),
      [`/accounts/${ISSUER}`]: () => json({ flags: { auth_required: true, auth_revocable: false, auth_clawback_enabled: true } }),
    });
    const a = await fetchClassicAccount("https://h.example", G, f);
    expect(a.issuers[ISSUER]).toEqual({ authRequired: true, authRevocable: false, clawbackEnabled: true });
    expect(a.balances[1]).toMatchObject({ code: "USD", clawback: true });
    expect(scoreClassicAccount(a, 1).factors.map((x) => x.id)).toEqual(["single-ed25519-signer", "clawback-asset-held", "auth-required-asset-held"]);
  });
  it("says when the account does not exist, and does not hide server errors", async () => {
    await expect(fetchClassicAccount("https://h.example", G, horizon({}))).rejects.toBeInstanceOf(AccountNotFoundError);
    await expect(fetchClassicAccount("https://h.example", G, horizon({ [`/accounts/${G}`]: () => json({}, 503) }))).rejects.toThrow("503");
  });
  it("retries a temporary Horizon error and then succeeds", async () => {
    let calls = 0;
    const flaky = (async (url: string) => {
      if (++calls === 1) return json({}, 503);
      return url.endsWith(G) ? json(acct({ balances: [{ asset_type: "native", balance: "1.0000000" }] })) : json({}, 404);
    }) as unknown as typeof fetch;
    const a = await fetchClassicAccount("https://h.example", G, flaky);
    expect(a.balances[0]!.code).toBe("XLM");
    expect(calls).toBe(2);
  });
  it("does not hide an issuer lookup failure", async () => {
    const f = horizon({ [`/accounts/${G}`]: () => json(acct()), [`/accounts/${ISSUER}`]: () => json({}, 500) });
    await expect(fetchClassicAccount("https://h.example", G, f)).rejects.toThrow("500");
  });
  it("has the same fields as the example the web app was built against", () => {
    const example = JSON.parse(readFileSync(new URL("../fixtures/scan.example.json", import.meta.url), "utf8"));
    const r = scan(account());
    expect(Object.keys(r).sort()).toEqual(Object.keys(example).sort());
    expect(Object.keys(r.assets[0]!).filter((k) => k !== "note").sort()).toEqual(Object.keys(example.assets[0]).sort());
    expect(Object.keys(r.factors[0]!).sort()).toEqual(Object.keys(example.factors[0]).sort());
  });
});

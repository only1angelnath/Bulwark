/** Audit the four live testnet fixtures and require the exact expected result. Read-only, no keys. */
import { readFileSync, writeFileSync } from "node:fs";
import { rpc } from "@stellar/stellar-sdk";
import { auditSmartAccount } from "../packages/core/src/oz-reader.js";
import { latestLedger } from "../packages/core/src/retry.js";
import { TESTNET_AUDIT_CONFIG } from "../packages/core/src/testnet.js";

const EXPECTED: Record<string, { findings: string[]; protected: boolean }> = {
  "oz-clean-hybrid": { findings: [], protected: true },
  "oz-threshold-diluted": { findings: ["BYP-002"], protected: false },
  "oz-classical-bypass": { findings: ["BYP-001"], protected: false },
  "oz-last-admin-gone": { findings: ["BYP-001", "BYP-003"], protected: false },
};
// Public address only, used as the simulation source.
const source = process.env.SOURCE_ADDRESS ?? "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const url = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const server = new rpc.Server(url, { allowHttp: url.startsWith("http://") });

async function main() {
  const file = new URL("../deployments/testnet-fixtures.json", import.meta.url);
  const fixtures: { name: string; address: string }[] = JSON.parse(readFileSync(file, "utf8")).fixtures;
  const sequence = await latestLedger(server);
  const results = [];
  let failed = 0;
  for (const name of Object.keys(EXPECTED)) {
    const fixture = fixtures.find((f) => f.name === name);
    if (!fixture) throw new Error(`fixture ${name} missing from testnet-fixtures.json`);
    const want = EXPECTED[name]!;
    const r = await auditSmartAccount(server, source, fixture.address, TESTNET_AUDIT_CONFIG);
    const got = r.findings.map((f) => f.id);
    const ok = JSON.stringify(got) === JSON.stringify(want.findings) && r.protected === want.protected;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${name}: rules=${r.rules.length} findings=${JSON.stringify(got)} protected=${r.protected}`);
    results.push({ name, address: fixture.address, findings: got, protected: r.protected });
  }
  if (failed) throw new Error(`${failed} fixture(s) did not match`);
  const out = new URL("../deployments/testnet-audit.json", import.meta.url);
  writeFileSync(out, JSON.stringify({ network: "testnet", method: "read-only simulation", ledger: sequence, results }, null, 2) + "\n");
  console.log(`all 4 fixtures match at ledger ${sequence}`);
}
main().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

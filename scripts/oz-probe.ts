/**
 * Spike 4: read an OpenZeppelin smart account's context rules by simulation (read-only, no secrets).
 *   npm run oz-probe -- <smartAccountContractId> [--json out.json]
 * Env (optional, comma-separated contract ids):
 *   PQ_VERIFIERS         verifier contracts known to check ML-DSA
 *   CLASSICAL_VERIFIERS  verifier contracts known to check Ed25519 / secp256r1 (passkey)
 * The fee-payer public address is taken from `stellar keys address bulwark-dev` (override with SOURCE_ADDRESS).
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { rpc } from "@stellar/stellar-sdk";
import { allowlistFromEnv, preliminaryVerdict, readRules } from "./lib/oz.js";

const account = process.argv[2];
if (!account || !account.startsWith("C")) { console.error("usage: npm run oz-probe -- <C...smart account id> [--json out.json]"); process.exit(1); }
const jsonOut = process.argv.includes("--json") ? process.argv[process.argv.indexOf("--json") + 1] : undefined;
const source = process.env.SOURCE_ADDRESS ?? execFileSync("stellar", ["keys", "address", "bulwark-dev"], { encoding: "utf8" }).trim();
const server = new rpc.Server(process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org");

(async () => {
  const res = await readRules(server, source, account, allowlistFromEnv());
  console.log(`\nsmart account ${account}\nrules reported: ${res.count}, decoded: ${res.rules.length}, ids scanned: 0..${res.scannedIds - 1}${res.complete ? "" : "  (INCOMPLETE)"}\n`);
  for (const r of res.rules) {
    console.log(`#${r.id} "${r.name}"  type=${r.type.kind}${"contract" in r.type ? ":" + r.type.contract.slice(0, 8) + "…" : ""}  validUntil=${r.validUntil ?? "never"}`);
    for (const s of r.signers) console.log(`    signer ${s.id}: ${s.kind}${s.verifier ? "  verifier=" + s.verifier.slice(0, 8) + "…  keyData=" + s.keyDataBytes + "B" : "  " + s.delegate}`);
    for (const p of r.policies) console.log(`    policy ${p.id}: ${p.address}`);
    console.log(`    => ${preliminaryVerdict(r)}`);
  }
  console.log("\nNote: this is a read-only data probe. The verdict line is preliminary; the Auditor will read policy parameters before judging.");
  if (jsonOut) { writeFileSync(jsonOut, JSON.stringify(res, null, 2) + "\n"); console.log(`wrote ${jsonOut}`); }
})().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

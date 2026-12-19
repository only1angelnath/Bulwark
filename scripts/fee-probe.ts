/**
 * BE-09 fee probe. Simulates add_signer(MlDsa65, <fresh random key>) against a vault and prints
 * the resource fee, resource usage and exactly which ledger entries change (including TTL
 * extensions). Simulation only: nothing is sent, no state changes, safe to repeat.
 *
 * Use it to explain why the first add_signer cost far more than a later one.
 *   npm run fee-probe -- <contractId> [classical|both]
 * Defaults: contractId from deployments/testnet.json; lanes "classical" (use "both" in Hybrid+).
 * Secrets are read into memory only and never printed. Testnet only.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Keypair, Networks, Operation, TransactionBuilder, authorizeEntry, rpc, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const RPC_URL = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const PASSPHRASE = Networks.TESTNET;
const server = new rpc.Server(RPC_URL);
const dep = JSON.parse(readFileSync("deployments/testnet.json", "utf8")) as { contractId: string; ctx: string };
const CONTRACT = process.argv[2] ?? dep.contractId;
const LANES = (process.argv[3] ?? "classical") as "classical" | "both";
const CTX = new TextEncoder().encode(dep.ctx);

const cliSecret = (n: string) => execFileSync("stellar", ["keys", "secret", n], { encoding: "utf8" }).trim();
const payer = Keypair.fromSecret(cliSecret("bulwark-dev"));
const owner = Keypair.fromSecret(cliSecret("bulwark-owner"));
const seedFile = join(homedir(), ".config", "bulwark", "demo-pq-seeds.json");
const primary = existsSync(seedFile) ? ml_dsa65.keygen(Buffer.from(JSON.parse(readFileSync(seedFile, "utf8")).primary, "hex")) : undefined;

const sha256 = (...p: Uint8Array[]) => createHash("sha256").update(Buffer.concat(p)).digest();
const sym = (s: string) => xdr.ScVal.scvSymbol(s);
const bytes = (b: Uint8Array) => xdr.ScVal.scvBytes(b);
const me = (k: string, v: xdr.ScVal) => new xdr.ScMapEntry({ key: sym(k), val: v });
const sigEntry = (id: Uint8Array, s: Uint8Array) => xdr.ScVal.scvMap([me("key_id", bytes(id)), me("sig", bytes(s))]);
const lane = (e?: xdr.ScVal) => xdr.ScVal.scvVec(e ? [e] : []);

function proof(payload: Uint8Array): xdr.ScVal {
  const c = sigEntry(sha256(Uint8Array.of(0), owner.rawPublicKey()), owner.sign(Buffer.from(payload)));
  if (LANES === "classical") return xdr.ScVal.scvMap([me("classical", lane(c)), me("pq", lane())]);
  if (!primary) throw new Error("lanes=both needs the demo PQ seed at " + seedFile);
  const id = sha256(Uint8Array.of(2), primary.publicKey);
  const p = sigEntry(id, ml_dsa65.sign(payload, primary.secretKey, { context: CTX }));
  return xdr.ScVal.scvMap([me("classical", lane(c)), me("pq", lane(p))]);
}

async function buildTx(args: xdr.ScVal[], auth?: xdr.SorobanAuthorizationEntry[]) {
  const acct = await server.getAccount(payer.publicKey());
  return new TransactionBuilder(acct, { fee: "100", networkPassphrase: PASSPHRASE })
    .addOperation(Operation.invokeContractFunction({ contract: CONTRACT, function: "add_signer", args, ...(auth ? { auth } : {}) }))
    .setTimeout(120).build();
}

const sizeOf = (x: { toXDR(f: "base64"): string } | null) => (x ? Buffer.from(x.toXDR("base64"), "base64").length : 0);

async function main() {
  const freshKey = ml_dsa65.keygen(randomBytes(32)).publicKey;
  const args = [xdr.ScVal.scvVec([sym("MlDsa65")]), bytes(freshKey)];
  const recorded = await server.simulateTransaction(await buildTx(args));
  if (!rpc.Api.isSimulationSuccess(recorded) || !recorded.result) throw new Error("recording simulation failed: " + ("error" in recorded ? recorded.error : "?"));
  const validUntil = recorded.latestLedger + 100;
  const signed = await Promise.all(recorded.result.auth.map((e) =>
    e.credentials.type === "sorobanCredentialsSourceAccount" ? e
      : authorizeEntry(e, async (_p, payload) => ({ signatureScVal: proof(payload) }), validUntil, PASSPHRASE)));
  const sim = await server.simulateTransaction(await buildTx(args, signed), undefined, "enforce");
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error("enforcing simulation failed: " + ("error" in sim ? sim.error : "?") + "\n(In Hybrid or later, pass 'both' as the second argument.)");

  const res = sim.transactionData.build().resources;
  console.log(`\nvault ${CONTRACT}  lanes=${LANES}  latestLedger=${sim.latestLedger}`);
  console.log(`minResourceFee: ${sim.minResourceFee} stroops = ${(Number(sim.minResourceFee) / 1e7).toFixed(4)} XLM`);
  console.log(`resources: instructions=${res.instructions} diskReadBytes=${res.diskReadBytes} writeBytes=${res.writeBytes}`);
  console.log(`footprint: readOnly=${res.footprint.readOnly.length} readWrite=${res.footprint.readWrite.length}`);

  console.log("\nstate changes:");
  const rows: Record<string, string | number>[] = [];
  let ttlLedgersAdded = 0;
  for (const c of sim.stateChanges ?? []) {
    const k = c.key;
    let what: string = k.type;
    if (k.type === "contractData") {
      const sv = k.contractData.key; what = `contractData:${sv.type}${sv.type === "scvVec" || sv.type === "scvSymbol" ? "" : ""}`;
    }
    const row: Record<string, string | number> = {
      kind: what,
      change: c.before ? (c.after ? "update" : "delete") : "create",
      bytesBefore: sizeOf(c.before), bytesAfter: sizeOf(c.after),
    };
    const b = c.before?.data, a = c.after?.data;
    if (a && a.type === "ttl") {
      const after = a.ttl.liveUntilLedgerSeq, before = b && b.type === "ttl" ? b.ttl.liveUntilLedgerSeq : 0;
      row.liveUntilBefore = before; row.liveUntilAfter = after;
      if (before) ttlLedgersAdded += after - before;
    }
    rows.push(row);
  }
  console.table(rows);
  console.log(`total ledgers of TTL added to EXISTING entries: ${ttlLedgersAdded}`);
  console.log("Reading guide: 'ttl' rows with a big (after - before) are TTL extensions we trigger in storage.rs.");
}
main().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

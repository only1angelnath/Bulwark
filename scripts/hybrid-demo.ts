/**
 * BE-07 hybrid demo on Stellar testnet. Drives the deployed Guard Vault through
 * Legacy -> PqAdded -> CanaryOk -> Hybrid using real Ed25519 + ML-DSA-65 signatures, then
 * shows classical-only and forged-PQ-leg attempts being rejected, and a hybrid-signed
 * sensitive call succeeding. Records tx hashes and resource usage to deployments/.
 *
 * Run:  npm run demo:testnet
 * Needs: deployments/testnet.json (from scripts/deploy-testnet.sh) and the Stellar CLI
 * identities bulwark-dev (fee payer) and bulwark-owner (vault classical signer).
 * Secrets are read into memory only and never printed. Testnet only.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Keypair, Networks, Operation, TransactionBuilder, authorizeEntry, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

// ---------- config ----------
const RPC_URL = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const PASSPHRASE = Networks.TESTNET;
const dep = JSON.parse(readFileSync("deployments/testnet.json", "utf8")) as { contractId: string; ctx: string };
const CONTRACT = dep.contractId;
const CTX = new TextEncoder().encode(dep.ctx); // must equal the vault's stored ctx ("bulwark/v1")
const server = new rpc.Server(RPC_URL);

const cliSecret = (name: string) => execFileSync("stellar", ["keys", "secret", name], { encoding: "utf8" }).trim();
const payer = Keypair.fromSecret(cliSecret("bulwark-dev"));
const owner = Keypair.fromSecret(cliSecret("bulwark-owner")); // the vault's Ed25519 signer

// ---------- ML-DSA keys (seeds kept outside the repo, mode 600) ----------
const seedFile = join(homedir(), ".config", "bulwark", "demo-pq-seeds.json");
function loadSeeds(): { primary: string; spare: string } {
  if (existsSync(seedFile)) return JSON.parse(readFileSync(seedFile, "utf8"));
  mkdirSync(join(homedir(), ".config", "bulwark"), { recursive: true });
  const s = { primary: randomBytes(32).toString("hex"), spare: randomBytes(32).toString("hex") };
  writeFileSync(seedFile, JSON.stringify(s), { mode: 0o600 });
  chmodSync(seedFile, 0o600);
  return s;
}
const seeds = loadSeeds();
const pqPrimary = ml_dsa65.keygen(Buffer.from(seeds.primary, "hex"));
const pqSpare = ml_dsa65.keygen(Buffer.from(seeds.spare, "hex"));

const sha256 = (...parts: Uint8Array[]) => createHash("sha256").update(Buffer.concat(parts)).digest();
const idOf = (tag: number, key: Uint8Array) => sha256(Uint8Array.of(tag), key); // matches contract signer_id()
const ED_ID = idOf(0, owner.rawPublicKey());
const PQ_ID = idOf(2, pqPrimary.publicKey);
const SPARE_ID = idOf(2, pqSpare.publicKey);

// ---------- ScVal builders for the contract's types ----------
const sym = (s: string) => xdr.ScVal.scvSymbol(s);
const bytes = (b: Uint8Array) => xdr.ScVal.scvBytes(b);
const entry = (k: string, v: xdr.ScVal) => new xdr.ScMapEntry({ key: sym(k), val: v });
const unit = (name: string) => xdr.ScVal.scvVec([sym(name)]); // contracttype unit enum variant
// Struct maps must have keys in sorted order: classical < pq, key_id < sig.
const sigEntry = (id: Uint8Array, sig: Uint8Array) =>
  xdr.ScVal.scvMap([entry("key_id", bytes(id)), entry("sig", bytes(sig))]);
const lane = (e?: xdr.ScVal) => xdr.ScVal.scvVec(e ? [e] : []);
const proofVal = (c?: xdr.ScVal, p?: xdr.ScVal) => xdr.ScVal.scvMap([entry("classical", lane(c)), entry("pq", lane(p))]);

type Lanes = "classical" | "pq" | "both";
type Tamper = "none" | "flip-pq-bit";

function buildProof(payload: Uint8Array, lanes: Lanes, signerPq: typeof pqPrimary, pqId: Uint8Array, tamper: Tamper): xdr.ScVal {
  const edSig = owner.sign(Buffer.from(payload));
  let pqSig = ml_dsa65.sign(payload, signerPq.secretKey, { context: CTX });
  if (tamper === "flip-pq-bit") { pqSig = Uint8Array.from(pqSig); pqSig[100] = (pqSig[100] ?? 0) ^ 1; }
  const c = lanes !== "pq" ? sigEntry(ED_ID, edSig) : undefined;
  const p = lanes !== "classical" ? sigEntry(pqId, pqSig) : undefined;
  return proofVal(c, p);
}

// ---------- chain helpers ----------
async function buildTx(fn: string, args: xdr.ScVal[], auth?: xdr.SorobanAuthorizationEntry[]) {
  const acct = await server.getAccount(payer.publicKey());
  return new TransactionBuilder(acct, { fee: "100", networkPassphrase: PASSPHRASE })
    .addOperation(Operation.invokeContractFunction({ contract: CONTRACT, function: fn, args, ...(auth ? { auth } : {}) }))
    .setTimeout(120)
    .build();
}

async function view(fn: string, args: xdr.ScVal[] = []): Promise<unknown> {
  const sim = await server.simulateTransaction(await buildTx(fn, args));
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error(`view ${fn} failed: ${"error" in sim ? sim.error : "no result"}`);
  return scValToNative(sim.result.retval);
}

interface Outcome { label: string; ok: boolean; txHash?: string; error?: string; minResourceFee?: string; instructions?: number; txBytes?: number; ledger?: number }
const EVIDENCE_FILE = "deployments/testnet-evidence.json";
// Resume-safe: keep evidence from an earlier, interrupted run against the same vault, and save after every step.
function priorEvidence(): Outcome[] {
  if (!existsSync(EVIDENCE_FILE)) return [];
  const prior = JSON.parse(readFileSync(EVIDENCE_FILE, "utf8")) as { contractId?: string; evidence?: Outcome[] };
  return prior.contractId === CONTRACT && Array.isArray(prior.evidence) ? prior.evidence : [];
}
const evidence: Outcome[] = priorEvidence();
function saveEvidence() {
  mkdirSync("deployments", { recursive: true });
  writeFileSync(EVIDENCE_FILE, JSON.stringify({ contractId: CONTRACT, ranAt: new Date().toISOString(), evidence }, null, 2) + "\n");
}
evidence.push = (...items: Outcome[]) => {
  for (const o of items) {
    const i = evidence.findIndex((e) => e.label === o.label);
    if (i >= 0) evidence.splice(i, 1);
    Array.prototype.push.call(evidence, o);
  }
  saveEvidence();
  return evidence.length;
};

async function call(label: string, fn: string, args: xdr.ScVal[], lanes: Lanes, opts: { pq?: typeof pqPrimary; pqId?: Uint8Array; tamper?: Tamper; expectReject?: boolean } = {}): Promise<Outcome> {
  const pq = opts.pq ?? pqPrimary, pqId = opts.pqId ?? PQ_ID, tamper = opts.tamper ?? "none";
  const recorded = await server.simulateTransaction(await buildTx(fn, args));
  if (!rpc.Api.isSimulationSuccess(recorded) || !recorded.result) {
    const o: Outcome = { label, ok: false, error: `recording simulation failed: ${"error" in recorded ? recorded.error : "?"}` };
    evidence.push(o); return o;
  }
  const validUntil = recorded.latestLedger + 100;
  const signed = await Promise.all(
    recorded.result.auth.map((e) =>
      e.credentials.type === "sorobanCredentialsSourceAccount"
        ? e
        : authorizeEntry(e, async (_pre, payload) => ({ signatureScVal: buildProof(payload, lanes, pq, pqId, tamper) }), validUntil, PASSPHRASE),
    ),
  );
  const tx = await buildTx(fn, args, signed);
  const enforced = await server.simulateTransaction(tx, undefined, "enforce"); // runs the real __check_auth
  if (!rpc.Api.isSimulationSuccess(enforced)) {
    const o: Outcome = { label, ok: false, error: ("error" in enforced ? enforced.error : "rejected").slice(0, 300) };
    evidence.push(o);
    console.log(`  ${opts.expectReject ? "REJECTED (expected)" : "REJECTED"}: ${label}`);
    return o;
  }
  const prepared = rpc.assembleTransaction(tx, enforced).build();
  prepared.sign(payer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") { const o: Outcome = { label, ok: false, error: "send error" }; evidence.push(o); return o; }
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  const ok = done.status === "SUCCESS";
  const o: Outcome = {
    label, ok, txHash: sent.hash,
    minResourceFee: enforced.minResourceFee,
    instructions: enforced.transactionData.build().resources.instructions,
    txBytes: Buffer.from(prepared.toXDR(), "base64").length,
    ...(ok ? { ledger: done.ledger } : { error: `tx status ${done.status}` }),
  };
  evidence.push(o);
  console.log(`  ${ok ? "OK" : "FAILED"}: ${label} -> https://stellar.expert/explorer/testnet/tx/${sent.hash}`);
  return o;
}

const phaseName = async () => String((await view("phase") as string[])[0]);
async function waitForLedger(target: number) {
  for (;;) {
    let sequence = 0;
    try { sequence = (await server.getLatestLedger()).sequence; } catch { /* transient network error: try again */ }
    if (sequence >= target) return;
    process.stdout.write(`  waiting for ledger ${target} (now ${sequence})\r`);
    await new Promise((r) => setTimeout(r, 5000));
  }
}

// ---------- the demo ----------
async function main() {
  console.log(`Vault ${CONTRACT}\nowner(ed25519) ${owner.publicKey()}\nPQ signer id ${PQ_ID.toString("hex").slice(0, 16)}...`);
  let phase = await phaseName();
  let counts = (await view("counts")) as { classical: number; pq: number };
  console.log(`start: phase=${phase} counts=${JSON.stringify(counts)}`);

  if (phase === "Legacy" && counts.pq === 0) {
    await call("1. add ML-DSA-65 signer (classical-signed, Legacy)", "add_signer", [unit("MlDsa65"), bytes(pqPrimary.publicKey)], "classical");
    phase = await phaseName();
  }
  if (phase === "PqAdded") {
    await call("2. record canary (ML-DSA signature ALONE)", "record_canary", [bytes(PQ_ID)], "pq");
    phase = await phaseName();
  }
  if (phase === "CanaryOk") {
    const pending = (await view("pending")) as { executable_at: number } | null;
    if (!pending) await call("3. begin_tighten(Hybrid) (classical-signed)", "begin_tighten", [unit("Hybrid")], "classical");
    const p2 = (await view("pending")) as { executable_at: number } | null;
    if (p2) { await waitForLedger(Number(p2.executable_at)); }
    await call("4. finalize_tighten (classical-signed, after timelock)", "finalize_tighten", [], "classical");
    phase = await phaseName();
  }
  console.log(`\nphase now: ${phase}`);
  if (phase !== "Hybrid") throw new Error(`expected Hybrid, got ${phase}`);

  const spareArgs = [unit("MlDsa65"), bytes(pqSpare.publicKey)];
  counts = (await view("counts")) as { classical: number; pq: number };
  await call("5. sensitive call with CLASSICAL ONLY (must be rejected)", "add_signer", spareArgs, "classical", { expectReject: true });
  await call("6. sensitive call with FORGED PQ leg, one bit flipped (must be rejected)", "add_signer", spareArgs, "both", { tamper: "flip-pq-bit", expectReject: true });
  if (counts.pq < 2) await call("7. sensitive call with BOTH signatures (must succeed)", "add_signer", spareArgs, "both");
  else console.log("  (spare PQ signer already registered; skipping step 7)");

  console.log("\n=== evidence ===");
  console.table(evidence.map((e) => ({ step: e.label.slice(0, 58), ok: e.ok, instr: e.instructions, fee: e.minResourceFee, bytes: e.txBytes, tx: e.txHash?.slice(0, 10) })));
  saveEvidence();
  console.log("wrote deployments/testnet-evidence.json");
}
main().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

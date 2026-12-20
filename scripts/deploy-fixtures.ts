/**
 * Deploys Auditor fixture accounts (OpenZeppelin v0.8.0 multisig account) on testnet.
 *   npm run deploy-fixtures            # deploys any fixture not yet in deployments/testnet-fixtures.json
 *
 * Accounts are created by the constructor only, so no signature is needed. A fixture is therefore
 * deployed directly in its final shape. It does NOT demonstrate how a user would get there.
 * Secrets: only the fee payer's secret is read (in-process, never printed). The ML-DSA seed file is
 * read only to derive a PUBLIC key. Throwaway Ed25519 keys are generated and their secrets discarded.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { Address, Keypair, Networks, Operation, StrKey, TransactionBuilder, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { preliminaryVerdict, readRules } from "./lib/oz.js";

const here = (p: string) => new URL(p, import.meta.url);
const oz = JSON.parse(readFileSync(here("../deployments/testnet-oz.json"), "utf8"));
const vf = JSON.parse(readFileSync(here("../deployments/testnet-verifier.json"), "utf8"));
const OUT = here("../deployments/testnet-fixtures.json");
const server = new rpc.Server(process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org");
const PASS = Networks.TESTNET;

const cli = (...a: string[]) => execFileSync("stellar", a, { encoding: "utf8" }).trim();
const payer = Keypair.fromSecret(cli("keys", "secret", "bulwark-dev"));
const ownerPub = StrKey.decodeEd25519PublicKey(cli("keys", "address", "bulwark-owner"));

// ML-DSA public key derived from the demo seed (public key only; the seed is never printed).
const seeds = JSON.parse(readFileSync(`${homedir()}/.config/bulwark/demo-pq-seeds.json`, "utf8"));
const pqPk = ml_dsa65.keygen(Buffer.from(seeds.primary, "hex")).publicKey;
const pqKeyData = createHash("sha256").update(pqPk).digest();

const external = (verifier: string, key: Uint8Array) =>
  xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("External"), new Address(verifier).toScVal(), xdr.ScVal.scvBytes(Buffer.from(key))]);
const edSigner = (pub: Uint8Array) => external(oz.ed25519Verifier, pub);
const pqSigner = () => external(vf.mldsa65Verifier, pqKeyData);
const noPolicies = () => xdr.ScVal.scvMap([]);
const thresholdPolicy = (n: number) =>
  xdr.ScVal.scvMap([new xdr.ScMapEntry({
    key: new Address(oz.simpleThresholdPolicy).toScVal(),
    val: xdr.ScVal.scvMap([new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("threshold"), val: xdr.ScVal.scvU32(n) })]),
  })]);

async function deployAccount(signers: xdr.ScVal[], policies: xdr.ScVal): Promise<{ id: string; tx: string }> {
  const acct = await server.getAccount(payer.publicKey());
  const tx = new TransactionBuilder(acct, { fee: "1000000", networkPassphrase: PASS })
    .addOperation(Operation.createCustomContract({
      address: new Address(payer.publicKey()),
      wasmHash: Buffer.from(oz.accountWasmHash, "hex"),
      salt: randomBytes(32),
      constructorArgs: [xdr.ScVal.scvVec(signers), policies],
    }))
    .setTimeout(120).build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error(`simulation failed: ${"error" in sim ? sim.error : "?"}`);
  const prepared = rpc.assembleTransaction(tx, sim).build();
  prepared.sign(payer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("send error");
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS" || !done.returnValue) throw new Error(`deploy status ${done.status}`);
  return { id: String(scValToNative(done.returnValue)), tx: sent.hash };
}

interface Fixture { name: string; address: string; tx: string; expected: string; note: string }
const have: Fixture[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).fixtures : [];

const defs: { name: string; expected: string; note: string; build: () => { signers: xdr.ScVal[]; policies: xdr.ScVal } }[] = [
  {
    name: "oz-clean-hybrid", expected: "protected: true (no bypass)",
    note: "One Default rule, no policy: Ed25519 signer AND ML-DSA-65 signer must both sign.",
    build: () => ({ signers: [edSigner(ownerPub), pqSigner()], policies: noPolicies() }),
  },
  {
    name: "oz-threshold-diluted", expected: "BYP-002 high",
    note: "Default rule with 2 Ed25519 signers + the ML-DSA signer and a threshold policy of 2: the two Ed25519 keys alone satisfy it (ML-DSA not required). Deployed directly in this state; the second Ed25519 key is a throwaway whose secret was discarded.",
    build: () => ({ signers: [edSigner(ownerPub), edSigner(Keypair.random().rawPublicKey()), pqSigner()], policies: thresholdPolicy(2) }),
  },
];

(async () => {
  for (const d of defs) {
    if (have.some((f) => f.name === d.name)) { console.log(`skip (already deployed): ${d.name}`); continue; }
    console.log(`deploying ${d.name} ...`);
    const b = d.build();
    const r = await deployAccount(b.signers, b.policies);
    have.push({ name: d.name, address: r.id, tx: r.tx, expected: d.expected, note: d.note });
    writeFileSync(OUT, JSON.stringify({ network: "testnet", ozVersion: oz.ozVersion, verifier: vf.mldsa65Verifier, ed25519Verifier: oz.ed25519Verifier, fixtures: have }, null, 2) + "\n");
    console.log(`  ${r.id}  https://stellar.expert/explorer/testnet/tx/${r.tx}`);
  }
  console.log("\n=== live read of each fixture (rule reader, read-only)");
  const allow = { pq: new Set([vf.mldsa65Verifier]), classical: new Set([oz.ed25519Verifier]) };
  for (const f of have) {
    const res = await readRules(server, payer.publicKey(), f.address, allow);
    console.log(`\n${f.name}  ${f.address}\n  expected: ${f.expected}   rules: ${res.count} decoded: ${res.rules.length}${res.complete ? "" : " (INCOMPLETE)"}`);
    for (const r of res.rules) {
      console.log(`  #${r.id} "${r.name}" type=${r.type.kind} policies=${r.policies.length}`);
      for (const s of r.signers) console.log(`     signer ${s.id}: ${s.kind}${s.verifier ? " keyData=" + s.keyDataBytes + "B" : ""}`);
      console.log(`     => ${preliminaryVerdict(r)}`);
    }
  }
})().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

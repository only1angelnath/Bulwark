/**
 * Deploys Auditor fixture accounts (OpenZeppelin v0.8.0 multisig account) on testnet.
 *   npm run deploy-fixtures     # deploys/finishes any fixture not yet complete in deployments/testnet-fixtures.json
 *
 * Every account starts from the constructor (no signature needed). Fixtures that need a second rule
 * then add it with a real `add_context_rule` call that the account itself authorizes: the owner's
 * Ed25519 key signs sha256(XDR(AuthDigestPreimage)) and the AuthPayload carries the chosen rule id.
 * The local digest is checked against the contract's own `auth_digest` view before anything is signed.
 *
 * Secrets: the fee payer's and the owner's secrets are read in-process via `stellar keys secret` and
 * never printed or written. The ML-DSA seed file is read only to derive a PUBLIC key. Throwaway
 * Ed25519 keys are generated and their secrets discarded.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { Address, Keypair, Networks, Operation, StrKey, TransactionBuilder, authorizeEntry, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { preliminaryVerdict, readRules, simView } from "./lib/oz.js";

const here = (p: string) => new URL(p, import.meta.url);
const oz = JSON.parse(readFileSync(here("../deployments/testnet-oz.json"), "utf8"));
const vf = JSON.parse(readFileSync(here("../deployments/testnet-verifier.json"), "utf8"));
const OUT = here("../deployments/testnet-fixtures.json");
const server = new rpc.Server(process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org");
const PASS = Networks.TESTNET;

const cli = (...a: string[]) => execFileSync("stellar", a, { encoding: "utf8" }).trim();
const payer = Keypair.fromSecret(cli("keys", "secret", "bulwark-dev"));
const ownerPub = StrKey.decodeEd25519PublicKey(cli("keys", "address", "bulwark-owner"));
const ownerKeypair = () => Keypair.fromSecret(cli("keys", "secret", "bulwark-owner")); // read only when a signed step needs it

// ML-DSA public key derived from the demo seed (public key only; the seed is never printed).
const seeds = JSON.parse(readFileSync(`${homedir()}/.config/bulwark/demo-pq-seeds.json`, "utf8"));
const pqPk = ml_dsa65.keygen(Buffer.from(seeds.primary, "hex")).publicKey;
const pqKeyData = createHash("sha256").update(pqPk).digest();

// ---- ScVal builders (shapes from OZ stellar-contracts v0.8.0 smart_account/storage.rs) ----
const sym = (k: string, v: xdr.ScVal) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val: v });
const external = (verifier: string, key: Uint8Array) =>
  xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("External"), new Address(verifier).toScVal(), xdr.ScVal.scvBytes(Buffer.from(key))]);
const edSigner = (pub: Uint8Array) => external(oz.ed25519Verifier, pub);
const pqSigner = () => external(vf.mldsa65Verifier, pqKeyData);
const noPolicies = () => xdr.ScVal.scvMap([]);
const thresholdPolicy = (n: number) =>
  xdr.ScVal.scvMap([new xdr.ScMapEntry({
    key: new Address(oz.simpleThresholdPolicy).toScVal(),
    val: xdr.ScVal.scvMap([sym("threshold", xdr.ScVal.scvU32(n))]),
  })]);
const typeDefault = () => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Default")]);
const typeCall = (c: string) => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("CallContract"), new Address(c).toScVal()]);

async function send(tx: ReturnType<TransactionBuilder["build"]>, sim: rpc.Api.SimulateTransactionSuccessResponse) {
  const prepared = rpc.assembleTransaction(tx, sim).build();
  prepared.sign(payer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("send error");
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS") throw new Error(`tx status ${done.status}`);
  return { hash: sent.hash, returnValue: done.returnValue };
}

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
  const r = await send(tx, sim);
  if (!r.returnValue) throw new Error("no return value");
  return { id: String(scValToNative(r.returnValue)), tx: r.hash };
}

/** Prints the tail of the simulation's diagnostic events (decoded by the stellar CLI) to expose inner errors. */
function explain(sim: rpc.Api.SimulateTransactionResponse, label: string): string {
  const lines: string[] = [];
  for (const ev of sim.events.slice(-14)) {
    try {
      const b64 = ev.toXDR("base64");
      const json = execFileSync("stellar", ["xdr", "decode", "--type", "DiagnosticEvent", "--input", "single-base64", "--output", "json", b64], { encoding: "utf8" });
      lines.push("    " + JSON.stringify(JSON.parse(json)).slice(0, 420));
    } catch { lines.push("    (event not decodable)"); }
  }
  return `${label}\n  diagnostic events (last ${lines.length}):\n${lines.join("\n")}`;
}

/** Number of auth contexts the host passes to __check_auth for this entry (root + all sub-invocations). */
function countContexts(inv: xdr.SorobanAuthorizedInvocation): number {
  return 1 + inv.subInvocations.reduce((n, s) => n + countContexts(s), 0);
}

/** add_context_rule on `account`, authorized by the Ed25519 owner through the account's own rule `viaRuleId`. */
async function addRule(account: string, ruleType: xdr.ScVal, name: string, signers: xdr.ScVal[], viaRuleId: number): Promise<string> {
  const owner = ownerKeypair();
  const ownerSigner = edSigner(ownerPub);
  const args = [ruleType, xdr.ScVal.scvString(name), xdr.ScVal.scvVoid(), xdr.ScVal.scvVec(signers), xdr.ScVal.scvMap([])];
  const build = async (auth?: xdr.SorobanAuthorizationEntry[]) => {
    const acct = await server.getAccount(payer.publicKey());
    return new TransactionBuilder(acct, { fee: "1000000", networkPassphrase: PASS })
      .addOperation(Operation.invokeContractFunction({ contract: account, function: "add_context_rule", args, ...(auth ? { auth } : {}) }))
      .setTimeout(120).build();
  };
  const rec = await server.simulateTransaction(await build());
  if (!rpc.Api.isSimulationSuccess(rec) || !rec.result) throw new Error(explain(rec, `recording simulation failed: ${"error" in rec ? rec.error : "?"}`));
  const validUntil = rec.latestLedger + 100;

  let signedCount = 0;
  const signed = await Promise.all(rec.result.auth.map(async (e) => {
    if (e.credentials.type === "sorobanCredentialsSourceAccount") return e; // sign every address-style variant (Address, AddressV2, ...)
    const ctxCount = countContexts(e.rootInvocation);
    const ruleIds = xdr.ScVal.scvVec(Array.from({ length: ctxCount }, () => xdr.ScVal.scvU32(viaRuleId)));
    return authorizeEntry(e, async (_pre, payload) => {
      signedCount++;
      const preimage = xdr.ScVal.scvMap([
        sym("account", new Address(account).toScVal()),
        sym("context_rule_ids", ruleIds),
        sym("signature_payload", xdr.ScVal.scvBytes(Buffer.from(payload))),
      ]);
      const digest = createHash("sha256").update(preimage.toXDR()).digest();
      const onChain = Buffer.from((await simView(server, payer.publicKey(), account, "auth_digest", [preimage])) as Uint8Array);
      if (!onChain.equals(digest)) throw new Error(`digest mismatch: local ${digest.toString("hex")} vs contract ${onChain.toString("hex")}`);
      const sig = owner.sign(digest);
      const authPayload = xdr.ScVal.scvMap([
        sym("context_rule_ids", ruleIds),
        sym("signers", xdr.ScVal.scvMap([new xdr.ScMapEntry({ key: ownerSigner, val: xdr.ScVal.scvBytes(Buffer.from(sig)) })])),
      ]);
      return { signatureScVal: authPayload };
    }, validUntil, PASS);
  }));

  if (signedCount === 0) throw new Error(`no auth entry was signed (credential types: ${rec.result.auth.map((x) => x.credentials.type).join(", ")})`);
  const tx = await build(signed);
  const enforced = await server.simulateTransaction(tx, undefined, "enforce"); // runs the real __check_auth
  if (!rpc.Api.isSimulationSuccess(enforced)) throw new Error(explain(enforced, `enforcing simulation rejected: ${("error" in enforced ? enforced.error : "?").slice(0, 300)}`));
  return (await send(tx, enforced)).hash;
}

interface Fixture { name: string; address: string; tx: string; setupTx?: string; pending?: boolean; expected: string; note: string }
const save = (f: Fixture[]) =>
  writeFileSync(OUT, JSON.stringify({ network: "testnet", ozVersion: oz.ozVersion, verifier: vf.mldsa65Verifier, ed25519Verifier: oz.ed25519Verifier, fixtures: f }, null, 2) + "\n");
const have: Fixture[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).fixtures : [];

interface Def {
  name: string; expected: string; note: string;
  build: () => { signers: xdr.ScVal[]; policies: xdr.ScVal };
  after?: (account: string) => Promise<string>;
}
const defs: Def[] = [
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
  {
    name: "oz-classical-bypass", expected: "BYP-001 critical (only)",
    note: "Rule #0 is the original Ed25519-only Default rule. Rule #1 (Default, Ed25519 + ML-DSA) was added afterwards with a signed add_context_rule. Rule #0 still authorizes any action with no ML-DSA signature. Uses a plain Ed25519 signer as the classical path; a passkey would be classified the same way. (docs/TESTING.md lists this fixture as oz-passkey-bypass.)",
    build: () => ({ signers: [edSigner(ownerPub)], policies: noPolicies() }),
    after: (a) => addRule(a, typeDefault(), "pq-hybrid", [edSigner(ownerPub), pqSigner()], 0),
  },
  {
    name: "oz-last-admin-gone", expected: "BYP-001 critical + BYP-003 critical",
    note: "Rule #0 is the original Ed25519-only Default rule. The only rule with ML-DSA is rule #1, scoped to CallContract(<the ML-DSA verifier address, used as an arbitrary target>). No unexpiring Default or self-targeted rule includes an ML-DSA signer, so no administrative path is PQ-protected.",
    build: () => ({ signers: [edSigner(ownerPub)], policies: noPolicies() }),
    after: (a) => addRule(a, typeCall(vf.mldsa65Verifier), "pq-scoped", [edSigner(ownerPub), pqSigner()], 0),
  },
];

(async () => {
  for (const d of defs) {
    let f = have.find((x) => x.name === d.name);
    if (f && !f.pending) { console.log(`skip (complete): ${d.name}`); continue; }
    if (!f) {
      console.log(`deploying ${d.name} ...`);
      const b = d.build();
      const r = await deployAccount(b.signers, b.policies);
      f = { name: d.name, address: r.id, tx: r.tx, expected: d.expected, note: d.note, ...(d.after ? { pending: true } : {}) };
      have.push(f); save(have);
      console.log(`  ${r.id}  https://stellar.expert/explorer/testnet/tx/${r.tx}`);
    } else console.log(`resuming setup for ${d.name} ${f.address}`);
    if (d.after && f.pending) {
      console.log("  adding second rule (signed add_context_rule) ...");
      f.setupTx = await d.after(f.address);
      delete f.pending; save(have);
      console.log(`  https://stellar.expert/explorer/testnet/tx/${f.setupTx}`);
    }
  }
  console.log("\n=== live read of each fixture (rule reader, read-only)");
  const allow = { pq: new Set([vf.mldsa65Verifier]), classical: new Set([oz.ed25519Verifier]) };
  for (const f of have) {
    const res = await readRules(server, payer.publicKey(), f.address, allow);
    console.log(`\n${f.name}  ${f.address}\n  expected: ${f.expected}   rules: ${res.count} decoded: ${res.rules.length}${res.complete ? "" : " (INCOMPLETE)"}`);
    for (const r of res.rules) {
      console.log(`  #${r.id} "${r.name}" type=${r.type.kind}${"contract" in r.type ? ":" + r.type.contract.slice(0, 6) + "…" : ""} policies=${r.policies.length}`);
      for (const s of r.signers) console.log(`     signer ${s.id}: ${s.kind}${s.verifier ? " keyData=" + s.keyDataBytes + "B" : ""}`);
      console.log(`     => ${preliminaryVerdict(r)}`);
    }
  }
})().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

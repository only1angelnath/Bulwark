/**
 * npm run fix-demo [-- --pause]
 * Deploys a throwaway OpenZeppelin account with a classical bypass, audits it, removes the weak rule
 * with a signed remove_context_rule, and audits again. Testnet only. Keys live in memory and are discarded.
 * The ML-DSA rule is never signed with here: on a real account, prove that key can sign before removing anything.
 */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Address, Keypair, Networks, Operation, TransactionBuilder, authorizeEntry, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { TESTNET_AUDIT_CONFIG, auditSmartAccount } from "@bulwark/core";

const json = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const oz = json("../deployments/testnet-oz.json");
const vf = json("../deployments/testnet-verifier.json");
const server = new rpc.Server("https://soroban-testnet.stellar.org");
const PASS = Networks.TESTNET;
const owner = Keypair.random();

const sym = (k: string, val: xdr.ScVal) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val });
const external = (verifier: string, key: Uint8Array) =>
  xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("External"), new Address(verifier).toScVal(), xdr.ScVal.scvBytes(Buffer.from(key))]);
const ownerSigner = external(oz.ed25519Verifier, owner.rawPublicKey());
const pqSigner = external(vf.mldsa65Verifier, createHash("sha256").update(ml_dsa65.keygen(randomBytes(32)).publicKey).digest());

async function build(op: xdr.Operation) {
  const source = await server.getAccount(owner.publicKey());
  return new TransactionBuilder(source, { fee: "1000000", networkPassphrase: PASS }).addOperation(op).setTimeout(120).build();
}

async function send(tx: Awaited<ReturnType<typeof build>>, sim: rpc.Api.SimulateTransactionResponse) {
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error(`simulation failed: ${"error" in sim ? sim.error.slice(0, 400) : "?"}`);
  const prepared = rpc.assembleTransaction(tx, sim).build();
  prepared.sign(owner);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("send error");
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS") throw new Error(`transaction ${done.status}`);
  console.log(`  https://stellar.expert/explorer/testnet/tx/${sent.hash}`);
  return done.returnValue;
}

/** Calls a function on the account, authorized by the owner's Ed25519 key through rule #0. */
async function callAsAccount(account: string, fn: string, args: xdr.ScVal[]) {
  const op = (auth?: xdr.SorobanAuthorizationEntry[]) =>
    Operation.invokeContractFunction({ contract: account, function: fn, args, ...(auth ? { auth } : {}) });
  const recorded = await server.simulateTransaction(await build(op()));
  if (!rpc.Api.isSimulationSuccess(recorded) || !recorded.result) throw new Error("recording simulation failed");
  const ruleIds = xdr.ScVal.scvVec([xdr.ScVal.scvU32(0)]);
  const auth = await Promise.all(recorded.result.auth.map((entry) =>
    authorizeEntry(entry, async (_preimage, payload) => {
      const digest = createHash("sha256").update(xdr.ScVal.scvMap([
        sym("account", new Address(account).toScVal()),
        sym("context_rule_ids", ruleIds),
        sym("signature_payload", xdr.ScVal.scvBytes(Buffer.from(payload))),
      ]).toXDR()).digest();
      return { signatureScVal: xdr.ScVal.scvMap([
        sym("context_rule_ids", ruleIds),
        sym("signers", xdr.ScVal.scvMap([new xdr.ScMapEntry({ key: ownerSigner, val: xdr.ScVal.scvBytes(Buffer.from(owner.sign(digest))) })])),
      ]) };
    }, recorded.latestLedger + 100, PASS)));
  const tx = await build(op(auth));
  await send(tx, await server.simulateTransaction(tx, undefined, "enforce"));
}

async function audit(account: string) {
  const result = await auditSmartAccount(server, owner.publicKey(), account, TESTNET_AUDIT_CONFIG);
  console.log(`  protected: ${result.protected}   findings: ${result.findings.map((f) => `${f.id} ${f.severity}`).join(", ") || "none"}`);
  return result;
}

async function pause(text: string) {
  if (!process.argv.includes("--pause")) return;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  await rl.question(`${text} Press Enter to continue. `);
  rl.close();
}

/** Friendbot can answer before the RPC server has the new account. */
async function waitForAccount() {
  for (let i = 0; i < 30; i++) {
    try {
      await server.getAccount(owner.publicKey());
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 2000));
    }
  }
  throw new Error("the funded account did not appear after a minute");
}

async function main() {
  console.log("1. funding a throwaway testnet key");
  if (!(await fetch(`https://friendbot.stellar.org?addr=${owner.publicKey()}`)).ok) throw new Error("friendbot failed, try again");
  await waitForAccount();

  console.log("2. deploying an account whose only rule is classical");
  const id = String(scValToNative((await (async () => {
    const tx = await build(Operation.createCustomContract({
      address: new Address(owner.publicKey()), wasmHash: Buffer.from(oz.accountWasmHash, "hex"), salt: randomBytes(32),
      constructorArgs: [xdr.ScVal.scvVec([ownerSigner]), xdr.ScVal.scvMap([])],
    }));
    return send(tx, await server.simulateTransaction(tx));
  })())!));

  console.log("3. adding an ML-DSA rule (the old rule stays, which is the usual mistake)");
  await callAsAccount(id, "add_context_rule", [
    xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Default")]), xdr.ScVal.scvString("pq-hybrid"), xdr.ScVal.scvVoid(),
    xdr.ScVal.scvVec([ownerSigner, pqSigner]), xdr.ScVal.scvMap([]),
  ]);

  console.log(`4. audit before the fix: ${id}`);
  const before = await audit(id);
  const serious = before.findings.filter((f) => f.severity === "critical" || f.severity === "high");
  if (serious.length !== 1 || serious[0]!.id !== "BYP-001" || serious[0]!.ruleId !== 0) throw new Error("unexpected findings, not removing anything");
  await pause("Audit this address on the web now (red).");

  console.log("5. removing rule #0");
  await callAsAccount(id, "remove_context_rule", [xdr.ScVal.scvU32(0)]);

  console.log("6. audit after the fix");
  if (!(await audit(id)).protected) throw new Error("still not protected");
  console.log(`\nFIXED: ${id}`);
}

main().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

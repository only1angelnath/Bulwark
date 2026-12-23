/**
 * Live testnet check of the migration planner: fresh throwaway account, plan, sign and send the deploy step,
 * plan again. The keys exist in memory only. Proves the XDR is real and the vault address is right.
 * Usage: npx tsx scripts/migrate-live.ts
 */
import { randomBytes } from "node:crypto";
import { parsePlanRequest, planMigration, readVaultStatus, testnetPlanChain } from "@bulwark/core";
import { Keypair, Networks, TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const server = new rpc.Server("https://soroban-testnet.stellar.org");
const chain = testnetPlanChain(server, "https://horizon-testnet.stellar.org");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const check = (ok: unknown, what: string) => { console.log(`${ok ? "ok " : "BAD"} ${what}`); if (!ok) process.exit(1); };

async function main() {
const owner = Keypair.random();
const funded = await fetch(`https://friendbot.stellar.org?addr=${owner.publicKey()}`);
check(funded.ok, `funded throwaway account ${owner.publicKey()}`);
const hex = () => Buffer.from(ml_dsa65.keygen(randomBytes(32)).publicKey).toString("hex");
const request = parsePlanRequest({ from: owner.publicKey(), pqPublicKey: hex(), sparePqPublicKey: hex() });

const first = await planMigration(chain, request);
check(first.blockers.length === 0 && first.steps[0]?.unsignedXdr, `plan 1: ${first.steps.length} steps, vault ${first.vault}`);
const tx = TransactionBuilder.fromXDR(first.steps[0]!.unsignedXdr!, Networks.TESTNET);
tx.sign(owner);
const sent = await server.sendTransaction(tx);
check(sent.status === "PENDING", `deploy sent ${sent.hash}`);
let deployed = false;
for (let i = 0; i < 30 && !deployed; i++) {
  await sleep(2000);
  deployed = (await chain.wasmHash(first.vault!)) !== null;
}
check(deployed, "vault exists at the predicted address");
const status = await readVaultStatus(server, owner.publicKey(), first.vault!);
check(status.phase === "Legacy" && status.counts.classical === 1, `vault phase ${status.phase}`);
const second = await planMigration(chain, request);
const step = second.steps.find((s) => !s.done);
check(second.steps[0]?.done && step?.kind === "add-pq-signer" && step.unsignedXdr, `plan 2: next is ${step?.title}, transaction built`);
console.log(`deploy tx: https://stellar.expert/explorer/testnet/tx/${sent.hash}`);
}
main().catch((e) => { console.error(e); process.exit(1); });

/**
 * Live testnet: a whole migration on a throwaway account (keys in memory only), then proof that the vault
 * rejects a transfer carrying only one of its two signatures. Writes deployments/testnet-migration.json.
 * Usage: npx tsx scripts/migrate-full.ts
 */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  SimulationRejected, executePlan, parsePlanRequest, pqKeyFromSeed, readVaultStatus, signAndSend, testnetPlanChain,
  type Lane, type VaultSigners,
} from "@bulwark/core";
import { Address, Asset, Keypair, Networks, Operation, TransactionBuilder, nativeToScVal, rpc, scValToNative } from "@stellar/stellar-sdk";

const server = new rpc.Server("https://soroban-testnet.stellar.org");
const chain = testnetPlanChain(server, "https://horizon-testnet.stellar.org");
const check = (ok: unknown, what: string) => { console.log(`${ok ? "ok " : "BAD"} ${what}`); if (!ok) throw new Error(what); };
const xlm = Asset.native().contractId(Networks.TESTNET);

async function main() {
  const signers: VaultSigners = { wallet: Keypair.random(), main: pqKeyFromSeed(randomBytes(32)), spare: pqKeyFromSeed(randomBytes(32)) };
  const owner = signers.wallet.publicKey();
  check((await fetch(`https://friendbot.stellar.org?addr=${owner}`)).ok, `funded throwaway account ${owner}`);
  const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
  const request = parsePlanRequest({ from: owner, pqPublicKey: hex(signers.main.publicKey), sparePqPublicKey: hex(signers.spare!.publicKey), timelockLedgers: 5 });

  const { plan, executed } = await executePlan(server, chain, request, signers, { log: (l) => console.log("   " + l) });
  const vault = plan.vault!;
  const status = await readVaultStatus(server, owner, vault);
  check(status.phase === "Strict" && status.counts.pq === 2, `vault ${vault} is ${status.phase} with ${status.counts.pq} ML-DSA keys`);

  const build = async (fn: string, contract: string, args: any[]) => {
    const account = await server.getAccount(owner);
    return new TransactionBuilder(account, { fee: "100000", networkPassphrase: Networks.TESTNET })
      .addOperation(Operation.invokeContractFunction({ contract, function: fn, args })).setTimeout(300).build();
  };
  const balance = async () => {
    const sim = await server.simulateTransaction(await build("balance", xlm, [new Address(vault).toScVal()]));
    if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error("balance read failed");
    return scValToNative(sim.result.retval) as bigint;
  };
  const before = await balance();
  check(before > 0n, `vault holds ${Number(before) / 1e7} XLM`);

  const args = [new Address(vault).toScVal(), new Address(owner).toScVal(), nativeToScVal(10_000_000n, { type: "i128" })];
  const transfer = async (lane: Lane) => {
    const unsignedXdr = (await server.prepareTransaction(await build("transfer", xlm, args))).toXDR();
    return signAndSend(server, { unsignedXdr, wallet: signers.wallet, vault: { id: vault, allow: { contract: xlm, functions: ["transfer"] }, lane, signers } });
  };
  const rejected: { lane: Lane; error: string }[] = [];
  for (const lane of ["vault-classical", "vault-pq"] as Lane[]) {
    try {
      await transfer(lane);
      check(false, `transfer with ${lane} only must be rejected`);
    } catch (e) {
      if (!(e instanceof SimulationRejected)) throw e;
      rejected.push({ lane, error: e.message.split("\n")[0]!.slice(0, 120) });
      check(/Auth/.test(e.message), `transfer with ${lane} only is rejected: ${rejected.at(-1)!.error}`);
    }
  }
  const both = await transfer("vault-both");
  check((await balance()) === before - 10_000_000n, `transfer with both signatures succeeds -> ${both.hash}`);

  writeFileSync("deployments/testnet-migration.json", JSON.stringify({
    ranAt: new Date().toISOString(), owner, vault,
    steps: executed.map((e) => ({ title: e.step.title, tx: e.hash })),
    rejectedInEnforcingSimulation: rejected, bothSignaturesTransferTx: both.hash,
  }, null, 2) + "\n");
  console.log("wrote deployments/testnet-migration.json");
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

/**
 * npm run fix-demo [-- --pause]
 * Deploys a throwaway OpenZeppelin account with a classical bypass, audits it, removes the weak rule
 * with a signed remove_context_rule, and audits again. Testnet only. Keys live in memory and are discarded.
 * The ML-DSA rule is never signed with here: on a real account, prove that key can sign before removing anything.
 */
import { createInterface } from "node:readline/promises";
import { Keypair, Networks, TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import { auditDemoAccount, createVulnerableAccount, fixDemoAccount, fixWithWallet, fund, type DemoAccount, type ExternalWallet } from "@bulwark/core";

const server = new rpc.Server("https://soroban-testnet.stellar.org");

async function audit(account: DemoAccount) {
  const result = await auditDemoAccount(server, account);
  console.log(`  protected: ${result.protected}   findings: ${result.findings.map((f) => `${f.id} ${f.severity}`).join(", ") || "none"}`);
  return result;
}

/** A throwaway key behaving like a browser wallet, to test the path the web app uses with Freighter. */
function testWallet(): ExternalWallet {
  const key = Keypair.random();
  return {
    publicKey: () => key.publicKey(),
    rawPublicKey: () => key.rawPublicKey(),
    signPayload: async (_preimage, payload) => key.sign(Buffer.from(payload)),
    signTransaction: async (x) => {
      const tx = TransactionBuilder.fromXDR(x, Networks.TESTNET);
      tx.sign(key);
      return tx.toXDR();
    },
  };
}

async function main() {
  const wallet = process.argv.includes("--wallet") ? testWallet() : undefined;
  if (wallet) await fund(wallet.publicKey());
  const account = await createVulnerableAccount(server, (text) => console.log(text), wallet);
  console.log(`Audit before the fix: ${account.id}`);
  await audit(account);
  if (process.argv.includes("--pause")) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    await rl.question("Audit this address on the web now (red). Press Enter to continue. ");
    rl.close();
  }
  console.log("Removing rule #0");
  console.log(`  https://stellar.expert/explorer/testnet/tx/${await (wallet ? fixWithWallet(server, wallet, account.id, 0) : fixDemoAccount(server, account))}`);
  console.log("Audit after the fix");
  if (!(await audit(account)).protected) throw new Error("still not protected");
  console.log(`\nFIXED: ${account.id}`);
}

main().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

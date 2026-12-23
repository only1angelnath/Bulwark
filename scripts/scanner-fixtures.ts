/**
 * Live testnet check of the scanner: creates classic accounts with known risky setups, scans each one and
 * compares score and factors. Throwaway keys, never saved. Writes deployments/testnet-scanner.json.
 * Usage: npx tsx scripts/scanner-fixtures.ts     (DRY=1 builds the transactions without any network)
 */
import { writeFileSync } from "node:fs";
import { scanAddress } from "@bulwark/core";
import { Account, Asset, Keypair, Networks, Operation, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";

const DRY = process.env.DRY === "1";
const HORIZON = "https://horizon-testnet.stellar.org";
const server = new rpc.Server("https://soroban-testnet.stellar.org");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const AUTH_REQUIRED = 1, REVOCABLE = 2, CLAWBACK = 8;

async function fund(): Promise<Keypair> {
  const key = Keypair.random();
  if (!DRY && !(await fetch(`https://friendbot.stellar.org?addr=${key.publicKey()}`)).ok) throw new Error("friendbot failed");
  return key;
}

async function submit(source: Keypair, ops: xdr.Operation[], extra: Keypair[] = []) {
  const account = DRY ? new Account(source.publicKey(), "1") : await server.getAccount(source.publicKey());
  const builder = new TransactionBuilder(account, { fee: "100000", networkPassphrase: Networks.TESTNET }).setTimeout(120);
  for (const op of ops) builder.addOperation(op);
  const tx = builder.build();
  tx.sign(source, ...extra);
  if (DRY) return;
  const sent = await server.sendTransaction(tx);
  if (sent.status !== "PENDING") throw new Error(`send failed: ${sent.status}`);
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS") throw new Error(`transaction ${sent.hash} ended ${done.status}`);
}

const second = () => ({ ed25519PublicKey: Keypair.random().publicKey(), weight: 1 });

/** An account holding (or only trusting) an asset from a fresh issuer with the given flags. */
async function holding(flags: number, opts: { authorize?: boolean; pay?: boolean } = {}) {
  const issuer = await fund();
  const holder = await fund();
  const asset = new Asset("BWRK", issuer.publicKey());
  await submit(issuer, [Operation.setOptions({ setFlags: flags as any })]);
  await submit(holder, [Operation.changeTrust({ asset })]);
  if (opts.authorize) await submit(issuer, [Operation.setTrustLineFlags({ trustor: holder.publicKey(), asset, flags: { authorized: true } })]);
  if (opts.pay) await submit(issuer, [Operation.payment({ destination: holder.publicKey(), asset, amount: "100" })]);
  return holder;
}

interface Case { name: string; what: string; score: number; factors: string[]; make: () => Promise<Keypair> }

const options = (o: Parameters<typeof Operation.setOptions>[0]) => async () => {
  const k = await fund();
  await submit(k, [Operation.setOptions(o)]);
  return k;
};

const CASES: Case[] = [
  { name: "multisig-2-of-2", what: "two Ed25519 keys, both needed", score: 20, factors: ["weak-multisig"],
    make: options({ signer: second(), masterWeight: 1, lowThreshold: 2, medThreshold: 2, highThreshold: 2 }) },
  { name: "one-key-can-pay", what: "two keys for admin, one key is enough to pay", score: 35, factors: ["single-ed25519-signer"],
    make: options({ signer: second(), masterWeight: 1, lowThreshold: 1, medThreshold: 1, highThreshold: 2 }) },
  { name: "master-disabled", what: "master key off, another Ed25519 key in control", score: 35, factors: ["single-ed25519-signer"],
    make: options({ signer: second(), masterWeight: 0 }) },
  { name: "clawback-asset", what: "holds an asset the issuer can claw back", score: 40, factors: ["clawback-asset-held", "single-ed25519-signer"],
    make: () => holding(REVOCABLE | CLAWBACK, { pay: true }) },
  { name: "auth-required-asset", what: "holds an asset whose issuer approves holders", score: 40, factors: ["auth-required-asset-held", "single-ed25519-signer"],
    make: () => holding(AUTH_REQUIRED | REVOCABLE, { authorize: true, pay: true }) },
  { name: "unauthorized-trustline", what: "trustline the issuer never authorized", score: 50, factors: ["auth-required-asset-held", "no-migration-path", "single-ed25519-signer"],
    make: () => holding(AUTH_REQUIRED | REVOCABLE) },
  { name: "sponsored-reserve", what: "a trustline reserve paid by a sponsor", score: 45, factors: ["no-migration-path", "single-ed25519-signer"],
    make: async () => {
      const sponsor = await fund(), holder = await fund(), issuer = await fund();
      const asset = new Asset("BWRK", issuer.publicKey());
      await submit(sponsor, [
        Operation.beginSponsoringFutureReserves({ sponsoredId: holder.publicKey() }),
        Operation.changeTrust({ asset, source: holder.publicKey() }),
        Operation.endSponsoringFutureReserves({ source: holder.publicKey() }),
      ], [holder]);
      return holder;
    } },
];

async function main() {
  const results = [];
  let bad = 0;
  for (const c of CASES) {
    const address = (await c.make()).publicKey();
    if (DRY) { console.log(`built ${c.name}`); continue; }
    let score = -1, factors: string[] = [];
    // Horizon can trail the ledger by a few seconds.
    for (let i = 0; i < 10; i++) {
      const r = await scanAddress(server, HORIZON, address);
      score = r.score;
      factors = r.factors.map((f) => f.id).sort();
      if (score === c.score && factors.join() === c.factors.join()) break;
      await sleep(3000);
    }
    const ok = score === c.score && factors.join() === c.factors.join();
    if (!ok) bad++;
    console.log(`${ok ? "ok " : "BAD"} ${c.name.padEnd(23)} score ${score} [${factors.join(", ")}]${ok ? "" : ` wanted ${c.score} [${c.factors.join(", ")}]`}  ${address}`);
    results.push({ name: c.name, what: c.what, address, score, factors, ok });
  }
  if (DRY) return;
  if (bad) throw new Error(`${bad} case(s) did not match`);
  writeFileSync("deployments/testnet-scanner.json", JSON.stringify({ ranAt: new Date().toISOString(), cases: results }, null, 2) + "\n");
  console.log("wrote deployments/testnet-scanner.json");
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

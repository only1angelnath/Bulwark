/** Owner actions on an existing vault. The wallet and the ML-DSA key sign exactly the call asked for. */
import { Networks, Operation, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import { retryTransient } from "./retry.js";
import { signAndSend, type VaultSigners } from "./signing.js";
import { GUARD_VAULT_WASM_HASH } from "./testnet.js";
import type { VaultStatus } from "./types.js";

/** Earlier Bulwark vault code, from before the canary fix. */
export const OLD_VAULT_WASM_HASHES = ["82f64890a306a2af35e1460c09307629ee3957fd4ac46fe9e0dd90ff3f98faa1"];

async function selfCall(server: rpc.Server, vault: string, fn: string, args: xdr.ScVal[], signers: VaultSigners) {
  const build = async (auth?: xdr.SorobanAuthorizationEntry[]) =>
    new TransactionBuilder(await retryTransient(() => server.getAccount(signers.wallet.publicKey())), { fee: "100000", networkPassphrase: Networks.TESTNET })
      .addOperation(Operation.invokeContractFunction({ contract: vault, function: fn, args, ...(auth ? { auth } : {}) }))
      .setTimeout(300).build();
  const unsigned = await build();
  const sim = await retryTransient(() => server.simulateTransaction(unsigned));
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error(`The network refused ${fn}. Nothing was sent.`);
  const allow = { contract: vault, functions: [fn], args: args.map((a) => a.toXdr("base64")) };
  return signAndSend(server, {
    unsignedXdr: (await build(sim.result.auth)).toXDR(), wallet: signers.wallet,
    vault: { id: vault, allow, lane: "vault-both", signers },
  });
}

export const upgradeVault = (server: rpc.Server, vault: string, signers: VaultSigners) =>
  selfCall(server, vault, "upgrade", [xdr.ScVal.scvBytes(Buffer.from(GUARD_VAULT_WASM_HASH, "hex"))], signers);

export interface PqOnlyChain { status(): Promise<VaultStatus>; begin(): Promise<unknown>; finalize(): Promise<unknown> }

export const pqOnlyChain = (server: rpc.Server, vault: string, signers: VaultSigners, status: () => Promise<VaultStatus>): PqOnlyChain => ({
  status,
  begin: () => selfCall(server, vault, "begin_tighten", [xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("PqOnly")])], signers),
  finalize: () => selfCall(server, vault, "finalize_tighten", [], signers),
});

/** Strict to PqOnly: start, wait for the timelock, finish. Reads the chain each time, so it can resume. */
export async function moveToPqOnly(chain: PqOnlyChain, log: (line: string) => void, sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))) {
  for (let i = 0; i < 60; i++) {
    const s = await retryTransient(() => chain.status());
    if (s.phase === "PqOnly") return log("Done. Your vault is now PqOnly.");
    if (s.phase !== "Strict") throw new Error("Finish protecting the account first: the vault must be Strict.");
    if (s.counts.pq < 2) throw new Error("PqOnly needs two post-quantum keys on the vault.");
    if (!s.pending) {
      log("Starting the move to PqOnly…");
      await chain.begin();
    } else if (s.pending.target !== "PqOnly") {
      throw new Error(`Another change (${s.pending.target}) is already waiting.`);
    } else if (s.pending.ledgersRemaining > 0) {
      log(`Waiting for the safety delay: ${s.pending.ledgersRemaining} ledgers left.`);
      await sleep(10_000);
    } else {
      log("Finishing the move…");
      await chain.finalize();
    }
  }
  throw new Error("This is taking too long. Press the button again to continue.");
}

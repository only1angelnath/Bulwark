/** Owner actions on an existing vault. The wallet and the ML-DSA key sign exactly the call asked for. */
import { Networks, Operation, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import { retryTransient } from "./retry.js";
import { signerId } from "./planner.js";
import { signAndSend, type PqKey, type VaultSigners, type Wallet } from "./signing.js";
import { GUARD_VAULT_WASM_HASH } from "./testnet.js";
import type { VaultStatus } from "./types.js";

/** Earlier Bulwark vault code, from before the canary fix. */
export const OLD_VAULT_WASM_HASHES = ["82f64890a306a2af35e1460c09307629ee3957fd4ac46fe9e0dd90ff3f98faa1"];

async function selfCall(server: rpc.Server, vault: string, fn: string, args: xdr.ScVal[], signers: VaultSigners, lane: "vault-both" | "vault-pq" = "vault-both") {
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
    vault: { id: vault, allow, lane, signers },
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

export interface ReplaceChain {
  status(): Promise<VaultStatus>;
  add(key: Uint8Array, by: PqKey): Promise<unknown>;
  prove(key: PqKey): Promise<unknown>;
  remove(id: string, by: PqKey): Promise<unknown>;
}

const idOf = (key: PqKey) => signerId(2, Buffer.from(key.publicKey));
const bytesOf = (hex: string) => xdr.ScVal.scvBytes(Buffer.from(hex, "hex"));

export const replaceChain = (server: rpc.Server, vault: string, wallet: Wallet, status: () => Promise<VaultStatus>): ReplaceChain => ({
  status,
  add: (key, by) => selfCall(server, vault, "add_signer", [xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("MlDsa65")]), xdr.ScVal.scvBytes(Buffer.from(key))], { wallet, main: by }),
  // The canary is signed by the new key alone, which proves that key works.
  prove: (key) => selfCall(server, vault, "record_canary", [bytesOf(idOf(key))], { wallet, main: key }, "vault-pq"),
  remove: (id, by) => selfCall(server, vault, "remove_signer", [bytesOf(id)], { wallet, main: by }),
});

/** Swaps the ML-DSA keys. Old keys go only after the new one has signed. Reads the chain each time, so it can resume. */
export async function replaceKeys(chain: ReplaceChain, next: { main: PqKey; spare: PqKey }, current: PqKey | null, log: (line: string) => void) {
  const [main, spare] = [idOf(next.main), idOf(next.spare)];
  for (let i = 0; i < 12; i++) {
    const s = await retryTransient(() => chain.status());
    const have = new Set(s.signers.map((x) => x.id));
    const by = have.has(main) ? next.main : current && have.has(idOf(current)) ? current : null;
    if (!by) throw new Error("Unlock your current recovery file first.");
    if (!have.has(main)) {
      log("Adding your new key…");
      await chain.add(next.main.publicKey, by);
    } else if (!have.has(spare)) {
      log("Adding your new spare key…");
      await chain.add(next.spare.publicKey, by);
    } else if (s.canary?.signerId !== main) {
      log("Proving the new key works…");
      await chain.prove(next.main);
    } else {
      const stale = s.signers.find((x) => x.alg !== "ed25519" && x.id !== main && x.id !== spare);
      if (!stale) return log("Done. Only your new recovery file works now. Delete the old one.");
      log("Removing an old key…");
      await chain.remove(stale.id, next.main);
    }
  }
  throw new Error("This is taking too long. Press the button again to continue.");
}

/** Drops a phase change that was started and not finished. */
export const cancelTighten = (server: rpc.Server, vault: string, signers: VaultSigners) => selfCall(server, vault, "cancel_tighten", [], signers);

/** Sends a token out of a vault. Both the wallet and the ML-DSA key sign exactly this transfer. */
import { Address, Asset, Networks, Operation, StrKey, TransactionBuilder, nativeToScVal, rpc, xdr } from "@stellar/stellar-sdk";
import { signAndSend, type VaultSigners, type Wallet } from "./signing.js";

export function toStroops(amount: string): bigint {
  const m = /^(\d{1,12})(?:\.(\d{1,7}))?$/.exec(amount.trim());
  const value = m ? BigInt(m[1]!) * 10_000_000n + BigInt((m[2] ?? "").padEnd(7, "0")) : 0n;
  if (value <= 0n) throw new Error("Enter an amount above zero, with up to 7 decimals.");
  return value;
}

export interface VaultSend { vault: string; to: string; amount: string; asset?: { code: string; issuer: string } }

export async function sendFromVault(server: rpc.Server, req: VaultSend, signers: VaultSigners): Promise<{ hash: string }> {
  if (!StrKey.isValidEd25519PublicKey(req.to)) throw new Error("Enter a G-address to send to.");
  const token = (req.asset ? new Asset(req.asset.code, req.asset.issuer) : Asset.native()).contractId(Networks.TESTNET);
  const args = [new Address(req.vault).toScVal(), new Address(req.to).toScVal(), nativeToScVal(toStroops(req.amount), { type: "i128" })];
  const build = async (auth?: xdr.SorobanAuthorizationEntry[]) =>
    new TransactionBuilder(await server.getAccount(signers.wallet.publicKey()), { fee: "100000", networkPassphrase: Networks.TESTNET })
      .addOperation(Operation.invokeContractFunction({ contract: token, function: "transfer", args, ...(auth ? { auth } : {}) }))
      .setTimeout(300).build();
  const sim = await server.simulateTransaction(await build());
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error("The transfer was rejected. Check the balance and that the receiver can hold this asset.");
  const allow = { contract: token, functions: ["transfer"], args: args.map((a) => a.toXdr("base64")) };
  return signAndSend(server, {
    unsignedXdr: (await build(sim.result.auth)).toXDR(), wallet: signers.wallet,
    vault: { id: req.vault, allow, lane: "vault-both", signers },
  });
}

/** Wallet to vault. Only the wallet signs, so no recovery file is needed. */
export async function depositToVault(server: rpc.Server, req: Omit<VaultSend, "to">, wallet: Wallet): Promise<{ hash: string }> {
  if (!StrKey.isValidContract(req.vault)) throw new Error("That is not a vault address.");
  const asset = req.asset ? new Asset(req.asset.code, req.asset.issuer) : Asset.native();
  const token = asset.contractId(Networks.TESTNET);
  const value = toStroops(req.amount);
  const build = async (op: xdr.Operation) =>
    new TransactionBuilder(await server.getAccount(wallet.publicKey()), { fee: "100000", networkPassphrase: Networks.TESTNET })
      .addOperation(op).setTimeout(300).build();
  try {
    await server.getContractInstance(token);
  } catch (e) {
    if ((e as { code?: number }).code !== 404) throw e;
    // First use of this asset in a contract: create its token contract.
    await signAndSend(server, { unsignedXdr: (await build(Operation.createStellarAssetContract({ asset }))).toXDR(), wallet });
  }
  const args = [new Address(wallet.publicKey()).toScVal(), new Address(req.vault).toScVal(), nativeToScVal(value, { type: "i128" })];
  const call = (auth?: xdr.SorobanAuthorizationEntry[]) => Operation.invokeContractFunction({ contract: token, function: "transfer", args, ...(auth ? { auth } : {}) });
  const sim = await server.simulateTransaction(await build(call()));
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error("The transfer was rejected. Check your balance.");
  return signAndSend(server, { unsignedXdr: (await build(call(sim.result.auth))).toXDR(), wallet });
}

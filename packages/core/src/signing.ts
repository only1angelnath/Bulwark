/**
 * Signs and sends plan steps. Keys stay with the caller: nothing here stores, logs or transmits a secret.
 * A vault authorization is only signed for an expected call on the expected vault.
 */
import { Address, Keypair, Networks, Operation, TransactionBuilder, authorizeEntry, rpc, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { signerId } from "./planner.js";
import { retryTransient } from "./retry.js";

/** Must equal the ctx the planner deploys the vault with. */
const CTX = new TextEncoder().encode("bulwark/v1");

export interface PqKey { publicKey: Uint8Array; secretKey: Uint8Array }
export const pqKeyFromSeed = (seed: Uint8Array): PqKey => ml_dsa65.keygen(seed);

export type Lane = "vault-classical" | "vault-pq" | "vault-both";
/** A wallet that signs for the user, such as a browser extension. Its secret never reaches this code. */
export interface ExternalWallet {
  publicKey(): string;
  rawPublicKey(): Uint8Array;
  signPayload(preimageXdr: string, payload: Uint8Array): Promise<Uint8Array>;
  signTransaction(txXdr: string): Promise<string>;
}
export type Wallet = Keypair | ExternalWallet;
export interface VaultSigners { wallet: Wallet; main: PqKey; spare?: PqKey }

export class SigningRefused extends Error {}
/** The chain's own __check_auth (or the call itself) refused it during simulation. Nothing was sent. */
export class SimulationRejected extends Error {}

const pqId = (k: PqKey) => signerId(2, Buffer.from(k.publicKey));
const sym = (s: string) => xdr.ScVal.scvSymbol(s);
const field = (k: string, v: xdr.ScVal) => new xdr.ScMapEntry({ key: sym(k), val: v });
/** Struct maps need sorted keys: classical < pq, key_id < sig. */
const sigEntry = (id: string, sig: Uint8Array) =>
  xdr.ScVal.scvMap([field("key_id", xdr.ScVal.scvBytes(Buffer.from(id, "hex"))), field("sig", xdr.ScVal.scvBytes(Buffer.from(sig)))]);

export function buildProof(payload: Uint8Array, lane: Lane, signers: VaultSigners, pq: PqKey = signers.main, walletSig?: Uint8Array): xdr.ScVal {
  const classical = lane === "vault-pq" ? [] : [
    sigEntry(signerId(0, Buffer.from(signers.wallet.rawPublicKey())), walletSig ?? (signers.wallet as Keypair).sign(Buffer.from(payload))),
  ];
  const quantum = lane === "vault-classical" ? [] : [sigEntry(pqId(pq), ml_dsa65.sign(payload, pq.secretKey, { context: CTX }))];
  return xdr.ScVal.scvMap([field("classical", xdr.ScVal.scvVec(classical)), field("pq", xdr.ScVal.scvVec(quantum))]);
}

export interface AllowedCall { args?: string[]; contract: string; functions: string[] }

export async function signAuth(
  entries: xdr.SorobanAuthorizationEntry[],
  opts: { vault: string; allow: AllowedCall; lane: Lane; signers: VaultSigners; validUntil: number },
): Promise<xdr.SorobanAuthorizationEntry[]> {
  return Promise.all(entries.map(async (entry) => {
    const e = entry as any;
    if (e.credentials.type === "sorobanCredentialsSourceAccount") return entry;
    const credentials = e.credentials.address ?? e.credentials.addressV2;
    if (!credentials || Address.fromScAddress(credentials.address).toString() !== opts.vault) {
      throw new SigningRefused("Asked to sign for an address that is not your vault.");
    }
    const call = e.rootInvocation.function.contractFn;
    const name = call ? String(call.functionName) : "";
    if (!call || e.rootInvocation.subInvocations.length
      || Address.fromScAddress(call.contractAddress).toString() !== opts.allow.contract || !opts.allow.functions.includes(name)) {
      throw new SigningRefused(`Refusing to sign an unexpected vault authorization (${name || "not a contract call"}).`);
    }
    if (opts.allow.args && call.args.map((a: xdr.ScVal) => a.toXdr("base64")).join() !== opts.allow.args.join()) {
      throw new SigningRefused("Refusing to sign a different amount or receiver.");
    }
    // A canary must be signed by the very key it names.
    let pq = opts.signers.main;
    if (name === "record_canary") {
      const encode = (v: xdr.ScVal | undefined) => v?.toXdr("base64");
      const wanted = encode(call.args[0]);
      const found = [opts.signers.main, opts.signers.spare].find((k) => k && encode(xdr.ScVal.scvBytes(Buffer.from(pqId(k), "hex"))) === wanted);
      if (!found) throw new SigningRefused("The canary names a key you do not hold.");
      pq = found;
    }
    // Browser wallets refuse to sign an address-bound (CAP-71) request for an address they do not hold,
    // such as your vault. The classic format is also valid. The checks above still limit what is signed.
    const toSign = "signPayload" in opts.signers.wallet && opts.lane !== "vault-pq" && e.credentials.addressV2
      ? new xdr.SorobanAuthorizationEntry({ credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(e.credentials.addressV2), rootInvocation: e.rootInvocation })
      : entry;
    return authorizeEntry(toSign, async (preimage, payload) => {
      const wallet = opts.signers.wallet;
      let walletSig: Uint8Array | undefined;
      if ("signPayload" in wallet && opts.lane !== "vault-pq") {
        walletSig = await wallet.signPayload(preimage.toXdr("base64"), payload);
        if (!Keypair.fromPublicKey(wallet.publicKey()).verify(Buffer.from(payload), Buffer.from(walletSig))) {
          throw new SigningRefused("The wallet signed with a different account or different data.");
        }
      }
      return { signatureScVal: buildProof(payload, opts.lane, opts.signers, pq, walletSig) };
    },
      opts.validUntil, Networks.TESTNET);
  }));
}

export interface SendRequest {
  /** Unsigned transaction holding one host-function operation, as the planner builds it. */
  unsignedXdr: string;
  wallet: Wallet;
  /** Present for vault calls; absent when only the wallet signs. */
  vault?: { id: string; allow: AllowedCall; lane: Lane; signers: VaultSigners };
}

export async function signAndSend(server: rpc.Server, req: SendRequest): Promise<{ hash: string }> {
  const parsed = TransactionBuilder.fromXDR(req.unsignedXdr, Networks.TESTNET) as any;
  if (parsed.source !== req.wallet.publicKey() || parsed.operations.length !== 1 || parsed.operations[0].type !== "invokeHostFunction") {
    throw new SigningRefused("Expected a single contract operation from your own account.");
  }
  const op = parsed.operations[0];
  let auth: xdr.SorobanAuthorizationEntry[] = op.auth ?? [];
  if (req.vault) {
    const { sequence } = await retryTransient(() => server.getLatestLedger());
    auth = await signAuth(auth, { ...req.vault, vault: req.vault.id, validUntil: sequence + 100 });
  } else if (auth.some((e: any) => e.credentials.type !== "sorobanCredentialsSourceAccount")) {
    throw new SigningRefused("This transaction needs a signature it should not need.");
  }
  const account = await retryTransient(() => server.getAccount(req.wallet.publicKey()));
  const tx = new TransactionBuilder(account, { fee: "100000", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.invokeHostFunction({ func: op.func, auth })).setTimeout(300).build();
  const sim = await retryTransient(() => server.simulateTransaction(tx, undefined, req.vault ? "enforce" : undefined));
  if (!rpc.Api.isSimulationSuccess(sim)) throw new SimulationRejected(("error" in sim ? sim.error : "simulation failed").slice(0, 300));
  const ready = rpc.assembleTransaction(tx, sim).build();
  let signed = ready;
  if ("signTransaction" in req.wallet) {
    const back = TransactionBuilder.fromXDR(await req.wallet.signTransaction(ready.toXDR()), Networks.TESTNET) as typeof ready;
    // Send only the exact transaction that was built here.
    if (!back.signatures.length || Buffer.compare(Buffer.from(back.hash()), Buffer.from(ready.hash())) !== 0) {
      throw new SigningRefused("The wallet returned a different or unsigned transaction.");
    }
    signed = back;
  } else {
    ready.sign(req.wallet);
  }
  const sent = await server.sendTransaction(signed);
  if (sent.status !== "PENDING") throw new Error(`Send failed (${sent.status}). Run again: finished steps are skipped.`);
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS") throw new Error(`Transaction ${sent.hash} ended ${done.status}.`);
  return { hash: sent.hash };
}

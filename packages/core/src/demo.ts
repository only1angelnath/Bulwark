/**
 * The "bypass, then fixed" demo, shared by `npm run fix-demo` and the web app. Testnet only.
 * The demo signs with a throwaway key. A user's wallet signs only after they ask and approve it.
 */
import { Address, Keypair, Networks, Operation, TransactionBuilder, authorizeEntry, hash, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { auditSmartAccount, readRules } from "./oz-reader.js";
import type { ExternalWallet } from "./signing.js";
import { TESTNET_AUDIT_CONFIG } from "./testnet.js";

/** From deployments/testnet-oz.json and testnet-verifier.json. */
const ED25519_VERIFIER = "CDAGR6AO26L535KOF3TUSQBSGWDDXMF2GI6AH4B2ASQ7EKFVLKEDNG4Q";
const MLDSA_VERIFIER = "CAOECPVIUO4BVTRT3T33PNKDCXYNSKLF4ASCZV7GSXH7HHQCU4QQHQVY";
const ACCOUNT_WASM_HASH = "223a4d56afb6c75f251e559d973e6f0b7893b300d3a67337714c4ee06cf71c2c";
const PASS = Networks.TESTNET;

const random32 = () => globalThis.crypto.getRandomValues(new Uint8Array(32));
const sym = (k: string, val: xdr.ScVal) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val });
const external = (verifier: string, key: Uint8Array) =>
  xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("External"), new Address(verifier).toScVal(), xdr.ScVal.scvBytes(Buffer.from(key))]);

export interface DemoAccount {
  id: string;
  owner: Keypair;
}

/** Who pays for a transaction and signs it. */
type Payer = Keypair | ExternalWallet;

async function build(server: rpc.Server, payer: Payer, op: xdr.Operation) {
  const source = await server.getAccount(payer.publicKey());
  return new TransactionBuilder(source, { fee: "1000000", networkPassphrase: PASS }).addOperation(op).setTimeout(300).build();
}

async function send(server: rpc.Server, payer: Payer, tx: Awaited<ReturnType<typeof build>>, sim: rpc.Api.SimulateTransactionResponse) {
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error(`simulation failed: ${"error" in sim ? sim.error.slice(0, 400) : "?"}`);
  let ready = rpc.assembleTransaction(tx, sim).build();
  if ("signTransaction" in payer) {
    const back = TransactionBuilder.fromXDR(await payer.signTransaction(ready.toXDR()), PASS) as typeof ready;
    // Send only the exact transaction that was built here.
    if (!back.signatures.length || Buffer.compare(Buffer.from(back.hash()), Buffer.from(ready.hash())) !== 0) {
      throw new Error("the wallet returned a different or unsigned transaction");
    }
    ready = back;
  } else {
    ready.sign(payer);
  }
  const sent = await server.sendTransaction(ready);
  if (sent.status === "ERROR" || sent.status === "TRY_AGAIN_LATER") throw new Error("the network did not accept the transaction, try again");
  const done = await server.pollTransaction(sent.hash, { attempts: 40 });
  if (done.status !== "SUCCESS") throw new Error(`transaction ${done.status}`);
  return { hash: sent.hash, value: done.returnValue };
}

/** The classical signer of a rule: a raw Ed25519 key, or a G account (Delegated) that a wallet controls. */
type RuleSigner = Keypair | ExternalWallet;
const signerScVal = (who: RuleSigner) =>
  "signPayload" in who
    ? xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Delegated"), new Address(who.publicKey()).toScVal()])
    : external(ED25519_VERIFIER, who.rawPublicKey());

/** Calls a function on the account, authorized through one of its rules. */
async function callAsAccount(
  server: rpc.Server, id: string, payer: Payer, who: RuleSigner, ruleId: number, fn: string, args: xdr.ScVal[],
) {
  const op = (auth?: xdr.SorobanAuthorizationEntry[]) =>
    Operation.invokeContractFunction({ contract: id, function: fn, args, ...(auth ? { auth } : {}) });
  const recorded = await server.simulateTransaction(await build(server, payer, op()));
  if (!rpc.Api.isSimulationSuccess(recorded) || !recorded.result) throw new Error("recording simulation failed");
  const ruleIds = xdr.ScVal.scvVec([xdr.ScVal.scvU32(ruleId)]);
  const validUntil = recorded.latestLedger + 200;
  const requests: xdr.ScVal[] = [];
  const auth = await Promise.all(recorded.result.auth.map((entry) =>
    authorizeEntry(entry, async (_preimage, payload) => {
      // OpenZeppelin's AuthDigestPreimage. An External key signs its hash; a Delegated G account authorizes the struct itself.
      const request = xdr.ScVal.scvMap([
        sym("account", new Address(id).toScVal()),
        sym("context_rule_ids", ruleIds),
        sym("signature_payload", xdr.ScVal.scvBytes(Buffer.from(payload))),
      ]);
      requests.push(request);
      const digest = hash(Buffer.from(request.toXDR()));
      // A delegated signer proves itself with its own entry below, so its slot here is empty.
      const proof = "signPayload" in who ? new Uint8Array() : who.sign(digest);
      return { signatureScVal: xdr.ScVal.scvMap([
        sym("context_rule_ids", ruleIds),
        sym("signers", xdr.ScVal.scvMap([new xdr.ScMapEntry({ key: signerScVal(who), val: xdr.ScVal.scvBytes(Buffer.from(proof)) })])),
      ]) };
    }, validUntil, PASS)));

  if ("signPayload" in who) {
    const address = who.publicKey();
    for (const request of requests) {
      // The account asks this G address to authorize __check_auth for exactly this request.
      const delegated = new xdr.SorobanAuthorizationEntry({
        credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(new xdr.SorobanAddressCredentials({
          address: new Address(address).toScAddress(),
          nonce: BigInt.asIntN(64, BigInt(`0x${Buffer.from(random32().slice(0, 8)).toString("hex")}`)),
          signatureExpirationLedger: 0,
          signature: xdr.ScVal.scvVoid(),
        })),
        rootInvocation: new xdr.SorobanAuthorizedInvocation({
          function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(new xdr.InvokeContractArgs({
            contractAddress: new Address(id).toScAddress(), functionName: "__check_auth", args: [request],
          })),
          subInvocations: [],
        }),
      });
      auth.push(await authorizeEntry(delegated, async (preimage, payload) => ({
        signature: Buffer.from(await who.signPayload(preimage.toXdr("base64"), payload)),
        publicKey: address,
      }), validUntil, PASS));
    }
  }

  const tx = await build(server, payer, op(auth));
  return (await send(server, payer, tx, await server.simulateTransaction(tx, undefined, "enforce"))).hash;
}

export const auditDemoAccount = (server: rpc.Server, { id, owner }: DemoAccount) =>
  auditSmartAccount(server, owner.publicKey(), id, TESTNET_AUDIT_CONFIG);

/** Asks friendbot for test XLM, retrying because the request can drop on a slow or busy network. */
export async function fund(address: string) {
  for (let attempt = 1; ; attempt++) {
    let problem: string;
    try {
      const res = await fetch(`https://friendbot.stellar.org?addr=${address}`);
      // 400 also means "already funded", which happens if an earlier answer was lost. The account check decides.
      if (res.ok || (res.status === 400 && attempt > 1)) return;
      problem = `it answered ${res.status}`;
    } catch (e) {
      const cause = (e as { cause?: { code?: string; message?: string } }).cause;
      problem = cause?.code ?? cause?.message ?? (e as Error).message;
    }
    if (attempt === 5) throw new Error(`could not fund the key with friendbot: ${problem}. Try again.`);
    await new Promise((done) => setTimeout(done, 2000 * attempt));
  }
}

/** Funds a throwaway key, deploys an account with a classical rule, then adds an ML-DSA rule beside it. */
export async function createVulnerableAccount(server: rpc.Server, step: (text: string) => void, wallet?: ExternalWallet): Promise<DemoAccount> {
  const owner = Keypair.random();
  const signer = signerScVal(wallet ?? owner);
  const pqSigner = external(MLDSA_VERIFIER, hash(Buffer.from(ml_dsa65.keygen(random32()).publicKey)));

  step("Funding a throwaway testnet key");
  await fund(owner.publicKey());
  // Friendbot can answer before the RPC server has the new account.
  for (let i = 0; ; i++) {
    try {
      await server.getAccount(owner.publicKey());
      break;
    } catch {
      if (i === 29) throw new Error("the funded account did not appear after a minute");
      await new Promise((done) => setTimeout(done, 2000));
    }
  }

  step("Deploying a smart account with a classical rule");
  const tx = await build(server, owner, Operation.createCustomContract({
    address: new Address(owner.publicKey()), wasmHash: Buffer.from(ACCOUNT_WASM_HASH, "hex"), salt: Buffer.from(random32()),
    constructorArgs: [xdr.ScVal.scvVec([signer]), xdr.ScVal.scvMap([])],
  }));
  const id = String(scValToNative((await send(server, owner, tx, await server.simulateTransaction(tx))).value!));

  step("Adding an ML-DSA rule and leaving the old one, the common mistake");
  await callAsAccount(server, id, owner, wallet ?? owner, 0, "add_context_rule", [
    xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Default")]), xdr.ScVal.scvString("pq-hybrid"), xdr.ScVal.scvVoid(),
    xdr.ScVal.scvVec([signer, pqSigner]), xdr.ScVal.scvMap([]),
  ]);
  return { id, owner };
}

/** Removes rule #0, only if the audit says it is the one bypass. Returns the transaction hash. */
export async function fixDemoAccount(server: rpc.Server, account: DemoAccount) {
  const before = await auditDemoAccount(server, account);
  const serious = before.findings.filter((f) => f.severity === "critical" || f.severity === "high");
  if (serious.length !== 1 || serious[0]!.id !== "BYP-001" || serious[0]!.ruleId !== 0) throw new Error("unexpected findings, not removing anything");
  return callAsAccount(server, account.id, account.owner, account.owner, 0, "remove_context_rule", [xdr.ScVal.scvU32(0)]);
}

/**
 * True only when this wallet can safely sign the removal by itself: the audit still offers it,
 * and the rule covers any action, has no policy and has this G address as its only signer.
 */
export async function canWalletFix(server: rpc.Server, address: string, account: string, ruleId: number) {
  const audit = await auditSmartAccount(server, address, account, TESTNET_AUDIT_CONFIG);
  if (!audit.findings.some((f) => f.fix?.removeRuleId === ruleId)) return false;
  const { rules } = await readRules(server, address, account, TESTNET_AUDIT_CONFIG.verifiers);
  const rule = rules.find((r) => r.id === ruleId);
  return !!rule && rule.type.kind === "Default" && rule.policies.length === 0 &&
    rule.signers.length === 1 && rule.signers[0]!.delegate === address;
}

/** Removes a bypass rule with the user's wallet, which signs the authorization and pays the fee. */
export async function fixWithWallet(server: rpc.Server, wallet: ExternalWallet, account: string, ruleId: number) {
  if (!(await canWalletFix(server, wallet.publicKey(), account, ruleId))) {
    throw new Error("this wallet cannot sign that change on its own");
  }
  return callAsAccount(server, account, wallet, wallet, ruleId, "remove_context_rule", [xdr.ScVal.scvU32(ruleId)]);
}

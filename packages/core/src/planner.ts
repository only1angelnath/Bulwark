/**
 * Migration planner: classic (G) account to Guard Vault. Stateless: it reads the chain and returns every step,
 * with unsigned XDR for the next one only (later steps need its result and the next sequence number).
 * Funds move LAST, once the vault already demands ML-DSA. Never signs and never accepts a seed.
 */
import { Address, Asset, Networks, Operation, StrKey, TransactionBuilder, hash, nativeToScVal, rpc, xdr } from "@stellar/stellar-sdk";
import { latestLedger, retryTransient } from "./retry.js";
import { MEASURED_STEP_FEES_STROOPS, fetchClassicAccount, type ClassicAccount } from "./scanner.js";
import { GUARD_VAULT_WASM_HASH } from "./testnet.js";
import { readVaultStatus } from "./vault-reader.js";
import type { MigrationPlan, MigrationStep, Phase, VaultStatus } from "./types.js";

export class PlanRequestError extends Error {}

export interface PlanRequest {
  from: string;
  pqPublicKey?: Buffer;
  sparePqPublicKey?: Buffer;
  target: "Hybrid" | "Strict";
  assets?: string[];
  keepXlm: number;
  timelockLedgers: number;
}

export interface PlanChain {
  account(address: string): Promise<ClassicAccount>;
  ledger(): Promise<number>;
  /** Hex wasm hash of a contract, or null when nothing is deployed there. */
  wasmHash(contractId: string): Promise<string | null>;
  vaultStatus(contractId: string): Promise<VaultStatus>;
  exists(contractId: string): Promise<boolean>;
  prepare(source: string, op: xdr.Operation): Promise<{ xdr: string; feeXlm: string }>;
}

const PHASES: Phase[] = ["Legacy", "PqAdded", "CanaryOk", "Hybrid", "Strict", "PqOnly"];
const ML_DSA_65_PK = 1952;
const FIELDS = ["from", "algorithm", "assets", "pqPublicKey", "sparePqPublicKey", "target", "keepXlm", "timelockLedgers"];

function publicKey(value: unknown, field: string): Buffer | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") {
    const hex = /^[0-9a-fA-F]+$/.test(value) && value.length === ML_DSA_65_PK * 2;
    const b = Buffer.from(value, hex ? "hex" : "base64");
    if (b.length === ML_DSA_65_PK) return b;
  }
  throw new PlanRequestError(`${field} must be an ML-DSA-65 public key (${ML_DSA_65_PK} bytes, hex or base64).`);
}

/** Unknown fields are refused, so a client cannot send a seed by mistake and have it accepted. */
export function parsePlanRequest(body: unknown): PlanRequest {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new PlanRequestError("Expected a JSON object.");
  const b = body as Record<string, unknown>;
  const unknown = Object.keys(b).filter((k) => !FIELDS.includes(k));
  if (unknown.length) throw new PlanRequestError(`Unknown field(s). Allowed: ${FIELDS.join(", ")}.`);
  if (typeof b.from !== "string" || !StrKey.isValidEd25519PublicKey(b.from)) throw new PlanRequestError("from must be a Stellar G address.");
  if (b.algorithm !== undefined && b.algorithm !== "ml-dsa-65") throw new PlanRequestError("Only ml-dsa-65 is supported.");
  const target = b.target ?? "Strict";
  if (target !== "Strict" && target !== "Hybrid") throw new PlanRequestError("target must be Strict or Hybrid.");
  const keepXlm = b.keepXlm ?? 10;
  if (typeof keepXlm !== "number" || !Number.isFinite(keepXlm) || keepXlm < 1 || keepXlm > 1e9) throw new PlanRequestError("keepXlm must be a number, at least 1.");
  const timelockLedgers = b.timelockLedgers ?? 20;
  if (typeof timelockLedgers !== "number" || !Number.isInteger(timelockLedgers) || timelockLedgers < 1 || timelockLedgers > 120960) {
    throw new PlanRequestError("timelockLedgers must be a whole number from 1 to 120960.");
  }
  if (b.assets !== undefined && !(Array.isArray(b.assets) && b.assets.every((a) => typeof a === "string"))) {
    throw new PlanRequestError('assets must be a list such as ["XLM", "USDC:G..."].');
  }
  const pqPublicKey = publicKey(b.pqPublicKey, "pqPublicKey");
  const sparePqPublicKey = publicKey(b.sparePqPublicKey, "sparePqPublicKey");
  if (sparePqPublicKey && !pqPublicKey) throw new PlanRequestError("sparePqPublicKey needs pqPublicKey.");
  if (sparePqPublicKey && pqPublicKey && sparePqPublicKey.equals(pqPublicKey)) throw new PlanRequestError("The spare key must differ from the main key.");
  return { from: b.from, pqPublicKey, sparePqPublicKey, target, assets: b.assets as string[] | undefined, keepXlm, timelockLedgers };
}

export const signerId = (tag: 0 | 2, key: Buffer): string => Buffer.from(hash(Buffer.concat([Buffer.from([tag]), key]))).toString("hex");

const createArgs = (from: string, req: PlanRequest) => ({
  address: new Address(from),
  wasmHash: Buffer.from(GUARD_VAULT_WASM_HASH, "hex"),
  salt: Buffer.from(hash(Buffer.from("bulwark/v1:vault"))),
  constructorArgs: [
    xdr.ScVal.scvBytes(Buffer.from(StrKey.decodeEd25519PublicKey(from))),
    xdr.ScVal.scvBytes(Buffer.from("bulwark/v1")),
    xdr.ScVal.scvU32(req.timelockLedgers),
  ],
});

/** The vault address follows from the owner: only the owner can deploy there, so no one can substitute another vault. */
export function vaultAddress(from: string, passphrase: string = Networks.TESTNET): string {
  const op = Operation.createCustomContract(createArgs(from, { timelockLedgers: 20 } as PlanRequest)) as any;
  const preimage = xdr.HashIdPreimage.envelopeTypeContractId(new xdr.HashIdPreimageContractId({
    networkId: hash(Buffer.from(passphrase)),
    contractIdPreimage: op.body.invokeHostFunctionOp.hostFunction.createContractV2.contractIdPreimage,
  }));
  return StrKey.encodeContract(hash(preimage.toXdr()));
}

const stroops = (s: string): bigint => {
  const [whole, frac = ""] = s.split(".");
  return BigInt(whole!) * 10_000_000n + BigInt(frac.padEnd(7, "0").slice(0, 7));
};
const amount = (n: bigint) => `${n / 10_000_000n}.${(n % 10_000_000n).toString().padStart(7, "0")}`;
const feeXlm = (i: number) => (MEASURED_STEP_FEES_STROOPS[i]! / 1e7).toFixed(4);
const unit = (name: string) => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name)]);
const bytes = (b: Buffer) => xdr.ScVal.scvBytes(b);

interface Draft { step: Omit<MigrationStep, "index" | "unsignedXdr">; op?: () => xdr.Operation | Promise<xdr.Operation>; wait?: string }

export async function planMigration(chain: PlanChain, req: PlanRequest): Promise<MigrationPlan> {
  const account = await chain.account(req.from);
  const vault = vaultAddress(req.from);
  const ledger = await chain.ledger();
  const warnings: string[] = [];
  const blockers: string[] = [];
  const done = (steps: MigrationStep[] = []): MigrationPlan =>
    ({ from: req.from, vault, network: "testnet", target: req.target, scannedAtLedger: ledger, steps, warnings, blockers });

  // ---- preflight: the wallet key must be able to authorize on its own ----
  const needed = Math.max(account.thresholds.med, 1);
  const master = account.signers.find((s) => s.key === req.from)?.weight ?? 0;
  if (master < needed) blockers.push("The account's own key cannot authorize a transfer by itself (multisig). This planner only supports single-key control.");
  if (account.sponsorships > 0) blockers.push("This account has sponsorships. Resolve them before migrating.");

  const deployed = await chain.wasmHash(vault);
  let status: VaultStatus | null = null;
  if (deployed !== null && deployed !== GUARD_VAULT_WASM_HASH) {
    blockers.push("A contract with different code is already at your vault address. Do not send funds to it.");
  } else if (deployed !== null) {
    status = await chain.vaultStatus(vault);
    const ownerId = signerId(0, Buffer.from(StrKey.decodeEd25519PublicKey(req.from)));
    const mine = new Set([req.pqPublicKey, req.sparePqPublicKey].filter((k): k is Buffer => !!k).map((k) => signerId(2, k)));
    if (!status.signers.some((s) => s.id === ownerId) || status.signers.some((s) => s.alg === "ed25519" && s.id !== ownerId)) {
      blockers.push("The vault's classical signers are not just your account key. Do not send funds to it.");
    }
    // A signer you do not hold could later block you (both signatures are needed), so it stops the plan.
    if (status.signers.some((s) => s.alg !== "ed25519" && !mine.has(s.id))) {
      blockers.push("The vault has an ML-DSA signer you did not provide. Send pqPublicKey (and the spare) that you hold.");
    }
  }
  if (blockers.length) return done();

  const phase = status ? PHASES.indexOf(status.phase) : 0;
  const goal = PHASES.indexOf(req.target);
  const has = (key: Buffer) => !!status?.signers.some((s) => s.id === signerId(2, key));
  const lane = (): MigrationStep["signer"] => (phase >= PHASES.indexOf("PqOnly") ? "vault-pq" : phase >= PHASES.indexOf("Hybrid") ? "vault-both" : "vault-classical");
  const invoke = (fn: string, args: xdr.ScVal[]) => () => Operation.invokeContractFunction({ contract: vault, function: fn, args });
  const vaultNote = " The wallet signs the transaction; the vault's authorization entry must be signed, then simulated again, before sending.";

  const drafts: Draft[] = [{
    step: { kind: "deploy-vault", title: "Deploy your Guard Vault", description: `Creates the vault at an address derived from your account, with your Ed25519 key as its first signer and a ${req.timelockLedgers}-ledger timelock.`, signer: "classic-wallet", estimatedFeeXlm: "unknown", irreversible: false, done: !!status },
    op: () => Operation.createCustomContract(createArgs(req.from, req)),
  }];

  const keys = [["main", req.pqPublicKey], ["spare", req.sparePqPublicKey]].filter(([, k]) => k) as [string, Buffer][];
  if (!keys.length) {
    warnings.push("Send pqPublicKey (the public half of your ML-DSA-65 key) to get the later steps as transactions. Never send the seed.");
  }
  for (const [name, key] of keys.length ? keys : ([["main", undefined]] as [string, Buffer | undefined][])) {
    drafts.push({
      step: { kind: "add-pq-signer", title: `Add the ${name} ML-DSA key`, description: `Registers the ${name} post-quantum public key.${vaultNote}`, signer: lane(), estimatedFeeXlm: feeXlm(0), irreversible: false, done: !!key && has(key) },
      op: key && invoke("add_signer", [unit("MlDsa65"), bytes(key)]),
    });
  }
  // Canary the spare first and the main key last: the contract remembers only the latest canary.
  for (const [name, key] of [...keys].reverse()) {
    const id = signerId(2, key);
    const main = req.pqPublicKey ? signerId(2, req.pqPublicKey) : "";
    drafts.push({
      step: { kind: "record-canary", title: `Prove the ${name} ML-DSA key works`, description: `A call signed by the ${name} ML-DSA key alone. If it lands, that key works from your device to the chain.${vaultNote}`, signer: "vault-pq", estimatedFeeXlm: feeXlm(1), irreversible: false, done: phase >= PHASES.indexOf("Hybrid") || status?.canary?.signerId === id || status?.canary?.signerId === main },
      op: invoke("record_canary", [bytes(Buffer.from(id, "hex"))]),
    });
  }

  const pending = status?.pending ?? null;
  if (pending && pending.target !== req.target) warnings.push(`A move to ${pending.target} is already pending. Finalize or cancel it first.`);
  const why = req.target === "Strict"
    ? "Every action, including transfers, will need both the Ed25519 and the ML-DSA signature."
    : "Signer changes and upgrades will need both signatures. Transfers will still need Ed25519 only.";
  drafts.push({
    step: { kind: "begin-tighten", title: `Start moving to ${req.target}`, description: `${why} Starts the timelock.${vaultNote}`, signer: lane(), estimatedFeeXlm: feeXlm(2), irreversible: false, done: phase >= goal || pending?.target === req.target },
    op: pending ? undefined : invoke("begin_tighten", [unit(req.target)]),
  });
  drafts.push({
    step: { kind: "finalize-tighten", title: `Finish moving to ${req.target}`, description: `${why} Phases never go back.${vaultNote}`, signer: lane(), estimatedFeeXlm: feeXlm(3), irreversible: true, done: phase >= goal },
    op: invoke("finalize_tighten", []),
    wait: pending && pending.ledgersRemaining > 0 ? `The timelock has ${pending.ledgersRemaining} ledger(s) left.` : undefined,
  });

  // ---- transfers, last ----
  const wanted = req.assets && new Set(req.assets);
  const reserve = BigInt(2 + (account.subentries ?? 0)) * 5_000_000n;
  for (const b of account.balances) {
    const name = b.issuer ? `${b.code}:${b.issuer}` : b.code;
    if (wanted && !wanted.has(name)) continue;
    if (b.liquidityPool) { warnings.push(`Liquidity pool shares (${b.code}) stay behind. Withdraw from the pool first.`); continue; }
    if (!b.authorized) { warnings.push(`${b.code} stays behind: this account is not authorized to move it.`); continue; }
    if (b.issuer && account.issuers[b.issuer]?.authRequired) { warnings.push(`${b.code} stays behind: its issuer must approve the vault first.`); continue; }
    const locked = stroops(b.sellingLiabilities ?? "0");
    if (locked > 0n) warnings.push(`Part of ${b.code} is locked by open offers and stays behind.`);
    const keep = b.issuer ? 0n : reserve + stroops(req.keepXlm.toFixed(7));
    const move = stroops(b.balance) - locked - keep;
    if (move <= 0n) continue;
    if (b.clawback) warnings.push(`${b.code} has clawback enabled: the issuer can still take it back from the vault.`);
    const asset = b.issuer ? new Asset(b.code, b.issuer) : Asset.native();
    const sac = asset.contractId(Networks.TESTNET);
    const ready = await chain.exists(sac);
    drafts.push({
      step: {
        kind: "transfer-asset", asset: name, signer: "classic-wallet", estimatedFeeXlm: "unknown", irreversible: true, done: false,
        title: ready ? `Move ${amount(move)} ${b.code} to the vault` : `Set up the token contract for ${b.code}`,
        description: ready
          ? `Sends ${amount(move)} ${b.code} from your account to the vault.${b.issuer ? "" : ` Keeps the reserve and ${req.keepXlm} XLM for fees.`}`
          : `${b.code} has no token contract yet. Create it, then ask for the plan again to move the balance.`,
      },
      op: () => ready
        ? Operation.invokeContractFunction({ contract: sac, function: "transfer", args: [new Address(req.from).toScVal(), new Address(vault).toScVal(), nativeToScVal(move, { type: "i128" })] })
        : Operation.createStellarAssetContract({ asset }),
    });
  }

  if (req.target === "Hybrid") warnings.push("Hybrid does not protect your funds: a transfer still needs only the Ed25519 signature. Use Strict for that.");
  if (req.target === "Strict" && !req.sparePqPublicKey) warnings.push("No spare ML-DSA key: in Strict, losing your one ML-DSA seed locks the funds for good. Add a spare before finishing.");
  if (req.timelockLedgers <= 100 && !status) warnings.push(`A ${req.timelockLedgers}-ledger timelock is a demo value (a few minutes at most).`);
  warnings.push("Testnet only, unaudited. Your account still signs transactions and pays fees with Ed25519.");

  const steps: MigrationStep[] = drafts.map((d, i) => ({ index: i + 1, ...d.step, unsignedXdr: null }));
  const next = steps.findIndex((s) => !s.done);
  const draft = next < 0 ? undefined : drafts[next]!;
  // A finalize with no pending change cannot be built.
  const buildable = draft?.op && !draft.wait && !(steps[next]!.kind === "finalize-tighten" && !pending);
  if (draft?.wait) warnings.unshift(draft.wait);
  if (buildable) {
    const built = await chain.prepare(req.from, await draft.op!());
    steps[next]!.unsignedXdr = built.xdr;
    if (steps[next]!.estimatedFeeXlm === "unknown") steps[next]!.estimatedFeeXlm = built.feeXlm;
  }
  return done(steps);
}

/** Live testnet implementation of PlanChain. */
export function testnetPlanChain(server: rpc.Server, horizonUrl: string): PlanChain {
  const missing = (e: unknown) => (e as { code?: number })?.code === 404;
  const instance = async (id: string): Promise<any | null> => {
    try { return await retryTransient(() => server.getContractInstance(id)); }
    catch (e) { if (missing(e)) return null; throw e; }
  };
  return {
    account: (a) => fetchClassicAccount(horizonUrl, a),
    ledger: () => latestLedger(server),
    wasmHash: async (id) => {
      const i = await instance(id);
      if (!i) return null;
      const h = i.executable.value;
      return Buffer.from(h?.value ?? h ?? []).toString("hex");
    },
    exists: async (id) => (await instance(id)) !== null,
    vaultStatus: (id) => readVaultStatus(server, "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG", id),
    prepare: async (source, op) => {
      const account = await retryTransient(() => server.getAccount(source));
      const tx = new TransactionBuilder(account, { fee: "100000", networkPassphrase: Networks.TESTNET }).addOperation(op).setTimeout(900).build();
      const ready = await retryTransient(() => server.prepareTransaction(tx));
      return { xdr: ready.toXDR(), feeXlm: (Number(ready.fee) / 1e7).toFixed(4) };
    },
  };
}

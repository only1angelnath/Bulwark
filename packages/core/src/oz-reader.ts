/**
 * Reads an OpenZeppelin smart account (stellar-contracts v0.8.0) and audits it.
 * Read-only: simulation only, never needs a secret key.
 *
 *   ContextRule { id, context_type, name, signers, signer_ids, policies, policy_ids, valid_until }
 *   Signer      = Delegated(Address) | External(verifier, key_data)
 */
import { Account, Address, Networks, Operation, TransactionBuilder, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { auditAccount, type AuditRule, type AuditSignerKind } from "./auditor.js";
import { latestLedger, retryTransient } from "./retry.js";
import type { AuditResult, Network } from "./types.js";

export type RuleType =
  | { kind: "Default" }
  | { kind: "CallContract"; contract: string }
  | { kind: "CreateContract"; wasmHash: string }
  | { kind: "CreateContractExternalRef"; owner: string; tag: string };

export interface DecodedSigner { kind: AuditSignerKind; id: number; verifier: string | null; delegate: string | null; keyDataBytes: number; keyDataHex: string }
export interface DecodedRule {
  id: number; name: string; type: RuleType; signers: DecodedSigner[]; policies: { id: number; address: string }[]; validUntil: number | null;
}
export interface VerifierAllowlist { pq: Set<string>; classical: Set<string> }
export interface AuditConfig { verifiers: VerifierAllowlist; thresholdPolicies: Set<string> }

/** A read-only contract call, returning the native JS value. */
export type View = (contract: string, fn: string, args: xdr.ScVal[]) => Promise<unknown>;

/** The chain answered and the call failed. Transport errors are NOT wrapped in this. */
export class ViewError extends Error {}

const hex = (b: unknown) => Buffer.from(b as Uint8Array).toString("hex");

function decodeType(v: unknown): RuleType {
  const a = v as unknown[];
  const tag = String(a[0]);
  if (tag === "Default") return { kind: "Default" };
  if (tag === "CallContract") return { kind: "CallContract", contract: String(a[1]) };
  if (tag === "CreateContract") return { kind: "CreateContract", wasmHash: hex(a[1]) };
  if (tag === "CreateContractExternalRef") return { kind: "CreateContractExternalRef", owner: String(a[1]), tag: String(a[2]) };
  throw new Error(`unknown ContextRuleType variant: ${tag}`);
}

function decodeSigner(v: unknown, id: number, allow: VerifierAllowlist): DecodedSigner {
  const a = v as unknown[];
  const tag = String(a[0]);
  if (tag === "Delegated") return { kind: "delegated", id, verifier: null, delegate: String(a[1]), keyDataBytes: 0, keyDataHex: "" };
  if (tag === "External") {
    const verifier = String(a[1]);
    const key = a[2] as Uint8Array;
    const kind: AuditSignerKind = allow.pq.has(verifier) ? "pq" : allow.classical.has(verifier) ? "classical" : "unknown-verifier";
    return { kind, id, verifier, delegate: null, keyDataBytes: key.length, keyDataHex: hex(key) };
  }
  throw new Error(`unknown Signer variant: ${tag}`);
}

export function decodeRule(n: Record<string, unknown>, allow: VerifierAllowlist): DecodedRule {
  const signers = n.signers as unknown[];
  const signerIds = n.signer_ids as number[];
  const policies = n.policies as string[];
  const policyIds = n.policy_ids as number[];
  if (signers.length !== signerIds.length || policies.length !== policyIds.length) throw new Error("signer/policy id arrays not aligned");
  return {
    id: Number(n.id), name: String(n.name), type: decodeType(n.context_type),
    signers: signers.map((s, i) => decodeSigner(s, Number(signerIds[i]), allow)),
    policies: policies.map((p, i) => ({ id: Number(policyIds[i]), address: String(p) })),
    validUntil: n.valid_until === null || n.valid_until === undefined ? null : Number(n.valid_until),
  };
}

const passphrase = (network: Network) => (network === "mainnet" ? Networks.PUBLIC : Networks.TESTNET);

/** `source` is any public G address; simulation does not check its sequence number. */
export async function simView(server: rpc.Server, source: string, contract: string, fn: string, args: xdr.ScVal[], network: Network = "testnet"): Promise<unknown> {
  const tx = new TransactionBuilder(new Account(source, "0"), { fee: "100", networkPassphrase: passphrase(network) })
    .addOperation(Operation.invokeContractFunction({ contract, function: fn, args })).setTimeout(60).build();
  const sim = await retryTransient(() => server.simulateTransaction(tx));
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new ViewError(`${fn} failed: ${"error" in sim ? sim.error : "no result"}`);
  return scValToNative(sim.result.retval);
}

/** Rule ids may have gaps (removed rules), so scan upward until `count` rules are found. */
export async function readRulesWith(view: View, account: string, allow: VerifierAllowlist) {
  const count = Number(await view(account, "get_context_rules_count", []));
  const rules: DecodedRule[] = [];
  const limit = count * 2 + 25;
  let id = 0;
  for (; rules.length < count && id < limit; id++) {
    let raw: unknown;
    try {
      raw = await view(account, "get_context_rule", [xdr.ScVal.scvU32(id)]);
    } catch (e) {
      if (e instanceof ViewError) continue; // no rule with this id
      throw e; // network trouble must not look like a missing rule
    }
    try {
      rules.push(decodeRule(raw as Record<string, unknown>, allow));
    } catch {
      // unreadable rule: the result is reported as incomplete
    }
  }
  return { count, rules, scannedIds: id, complete: rules.length === count };
}

export const readRules = (server: rpc.Server, source: string, account: string, allow: VerifierAllowlist) =>
  readRulesWith((c, f, a) => simView(server, source, c, f, a), account, allow);

/** null means the Auditor cannot analyse this policy. */
async function getThreshold(view: View, policy: string, ruleId: number, account: string, known: Set<string>): Promise<number | null> {
  if (!known.has(policy)) return null;
  try {
    const args = [xdr.ScVal.scvU32(ruleId), new Address(account).toScVal()];
    return Number(await view(policy, "get_threshold", args));
  } catch (e) {
    if (e instanceof ViewError) return null;
    throw e;
  }
}

export async function auditWith(view: View, account: string, config: AuditConfig, network: Network, currentLedger: number): Promise<AuditResult> {
  let read: Awaited<ReturnType<typeof readRulesWith>>;
  try {
    read = await readRulesWith(view, account, config.verifiers);
  } catch (e) {
    if (!(e instanceof ViewError)) throw e;
    return unsupported(account, network, currentLedger);
  }
  const rules: AuditRule[] = [];
  for (const r of read.rules) {
    const policies = [];
    for (const p of r.policies) {
      policies.push({ address: p.address, threshold: await getThreshold(view, p.address, r.id, account, config.thresholdPolicies) });
    }
    const type = r.type.kind === "CallContract" ? { kind: r.type.kind, contract: r.type.contract } : { kind: r.type.kind };
    rules.push({ id: r.id, name: r.name, type, signers: r.signers, policies, validUntil: r.validUntil });
  }
  const result = auditAccount({ contractId: account, network, rules, complete: read.complete, currentLedger });
  return { ...result, scannedAtLedger: currentLedger };
}

function unsupported(contractId: string, network: Network, scannedAtLedger: number): AuditResult {
  return {
    contractId, network, scannedAtLedger, protected: false, rules: [],
    findings: [{
      id: "INFO-001", severity: "info", ruleId: null,
      title: "Not a supported smart account",
      why: "The context rules could not be read. This may not be an OpenZeppelin v0.8.0 smart account, or the contract may not exist on this network.",
    }],
    caveats: ["No rules were checked, so nothing is known about bypasses on this address."],
  };
}

export async function auditSmartAccount(server: rpc.Server, source: string, account: string, config: AuditConfig, network: Network = "testnet"): Promise<AuditResult> {
  const sequence = await latestLedger(server);
  return auditWith((c, f, a) => simView(server, source, c, f, a, network), account, config, network, sequence);
}

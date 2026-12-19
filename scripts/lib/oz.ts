/**
 * Reader/decoder for OpenZeppelin Stellar smart accounts (stellar-contracts v0.8.0).
 * Shapes come from packages/accounts/src/smart_account/storage.rs:
 *   ContextRule { id, context_type, name, signers, signer_ids, policies, policy_ids, valid_until }
 *   ContextRuleType = Default | CallContract(Address) | CreateContract(BytesN<32>) | CreateContractExternalRef(Address, String)
 *   Signer          = Delegated(Address) | External(verifier Address, key_data Bytes)
 * Read-only: uses simulation only. Never needs a secret key.
 */
import { Networks, Operation, TransactionBuilder, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";

export type RuleType =
  | { kind: "Default" }
  | { kind: "CallContract"; contract: string }
  | { kind: "CreateContract"; wasmHash: string }
  | { kind: "CreateContractExternalRef"; owner: string; tag: string };

export type SignerKind = "pq" | "classical" | "delegated" | "unknown-verifier";
export interface DecodedSigner { kind: SignerKind; id: number; verifier: string | null; delegate: string | null; keyDataBytes: number; keyDataHex: string }
export interface DecodedRule {
  id: number; name: string; type: RuleType; signers: DecodedSigner[]; policies: { id: number; address: string }[]; validUntil: number | null;
}
export interface VerifierAllowlist { pq: Set<string>; classical: Set<string> }

export const allowlistFromEnv = (): VerifierAllowlist => ({
  pq: new Set((process.env.PQ_VERIFIERS ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
  classical: new Set((process.env.CLASSICAL_VERIFIERS ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
});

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
    const verifier = String(a[1]); const key = a[2] as Uint8Array;
    const kind: SignerKind = allow.pq.has(verifier) ? "pq" : allow.classical.has(verifier) ? "classical" : "unknown-verifier";
    return { kind, id, verifier, delegate: null, keyDataBytes: key.length, keyDataHex: hex(key) };
  }
  throw new Error(`unknown Signer variant: ${tag}`);
}

/** Decode a ContextRule ScVal (already converted with scValToNative). */
export function decodeRule(n: Record<string, unknown>, allow: VerifierAllowlist): DecodedRule {
  const signers = n.signers as unknown[]; const signerIds = n.signer_ids as number[];
  const policies = n.policies as string[]; const policyIds = n.policy_ids as number[];
  if (signers.length !== signerIds.length || policies.length !== policyIds.length) throw new Error("signer/policy id arrays not aligned");
  return {
    id: Number(n.id), name: String(n.name), type: decodeType(n.context_type),
    signers: signers.map((s, i) => decodeSigner(s, Number(signerIds[i]), allow)),
    policies: policies.map((p, i) => ({ id: Number(policyIds[i]), address: String(p) })),
    validUntil: n.valid_until === null || n.valid_until === undefined ? null : Number(n.valid_until),
  };
}

/**
 * PRELIMINARY single-rule check, not the full Auditor. A rule with no policies needs ALL of its
 * signers, so it is PQ-protected only if it contains a PQ signer. A rule with policies may need
 * fewer signers (threshold), so it is reported as unanalysed until we read the policy.
 */
export function preliminaryVerdict(r: DecodedRule): "pq-required" | "NO-PQ-REQUIRED (possible bypass)" | "policy: unanalysed" {
  if (r.policies.length > 0) return "policy: unanalysed";
  return r.signers.some((s) => s.kind === "pq") ? "pq-required" : "NO-PQ-REQUIRED (possible bypass)";
}

export async function simView(server: rpc.Server, source: string, contract: string, fn: string, args: xdr.ScVal[]): Promise<unknown> {
  const acct = await server.getAccount(source);
  const tx = new TransactionBuilder(acct, { fee: "100", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.invokeContractFunction({ contract, function: fn, args })).setTimeout(60).build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error(`${fn}(${args.length} args) failed: ${"error" in sim ? sim.error : "no result"}`);
  return scValToNative(sim.result.retval);
}

/** Read every context rule. Rule ids may not be contiguous (removed rules leave gaps), so we scan upward until `count` rules are found. */
export async function readRules(server: rpc.Server, source: string, account: string, allow: VerifierAllowlist) {
  const count = Number(await simView(server, source, account, "get_context_rules_count", []));
  const rules: DecodedRule[] = []; const misses: number[] = []; let id = 0;
  const limit = count * 2 + 25;
  while (rules.length < count && id < limit) {
    try { rules.push(decodeRule((await simView(server, source, account, "get_context_rule", [xdr.ScVal.scvU32(id)])) as Record<string, unknown>, allow)); }
    catch (e) { misses.push(id); if (misses.length === 1) console.error(`  (rule id ${id}: ${(e as Error).message.slice(0, 120)})`); }
    id++;
  }
  return { count, rules, scannedIds: id, complete: rules.length === count };
}

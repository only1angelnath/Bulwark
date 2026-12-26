import { Account, Keypair, Networks, SorobanDataBuilder, StrKey, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { auditAccount, type AuditRule, type AuditSigner } from "./auditor.js";
import { buildRemoveRuleTx } from "./fix-tx.js";

const signer = (kind: "pq" | "classical"): AuditSigner => ({ kind, verifier: null, keyDataHex: "00", delegate: null });
const rule = (id: number, over: Partial<AuditRule> = {}): AuditRule => ({ id, name: "r", type: { kind: "Default" }, signers: [signer("classical")], policies: [], validUntil: null, ...over });
const offered = (rules: AuditRule[], complete = true) =>
  auditAccount({ contractId: "C", network: "testnet", rules, complete }).findings.flatMap((f) => (f.fix?.removeRuleId === undefined ? [] : [f.fix.removeRuleId]));
const strong = rule(1, { signers: [signer("classical"), signer("pq")] });

describe("fix transaction", () => {
  it("is offered only when a lasting ML-DSA rule for any action stays behind", () => {
    expect(offered([rule(0), strong])).toEqual([0]);
    expect(offered([rule(0)])).toEqual([]);
    expect(offered([rule(0), { ...strong, validUntil: 999 }])).toEqual([]);
    expect(offered([rule(0), { ...strong, type: { kind: "CallContract", contract: "C" } }])).toEqual([]);
    expect(offered([rule(0), { ...strong, policies: [{ address: "P", threshold: 5 }] }])).toEqual([]);
    expect(offered([rule(0), strong], false)).toEqual([]);
  });

  it("builds an unsigned call that removes that rule", async () => {
    const payer = Keypair.random().publicKey();
    const server = {
      getAccount: async () => new Account(payer, "1"),
      simulateTransaction: async () => ({ id: "1", latestLedger: 1, minResourceFee: "100", transactionData: new SorobanDataBuilder().build().toXDR("base64"), results: [{ auth: [], xdr: xdr.ScVal.scvVoid().toXDR("base64") }] }),
    } as unknown as rpc.Server;
    const built = TransactionBuilder.fromXDR(await buildRemoveRuleTx(server, payer, StrKey.encodeContract(Buffer.alloc(32)), 0), Networks.TESTNET);
    expect(built.signatures).toHaveLength(0);
    expect(built.operations).toHaveLength(1);
    expect(built.toXDR()).toBeTruthy();
    await expect(buildRemoveRuleTx(server, "nope", "C", 0)).rejects.toThrow("G-address");
  });
});

import { Account, Address, Keypair, Networks, Operation, SorobanDataBuilder, StrKey, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { describe, expect, it } from "vitest";
import { signerId } from "./planner.js";
import { SigningRefused, SimulationRejected, buildProof, pqKeyFromSeed, signAndSend, signAuth, type VaultSigners } from "./signing.js";

const vault = StrKey.encodeContract(Buffer.alloc(32, 5));
const other = StrKey.encodeContract(Buffer.alloc(32, 6));
const signers: VaultSigners = { wallet: Keypair.random(), main: pqKeyFromSeed(new Uint8Array(32).fill(1)), spare: pqKeyFromSeed(new Uint8Array(32).fill(2)) };
const allow = { contract: vault, functions: ["add_signer", "record_canary"] };

const entry = (fn: string, args: xdr.ScVal[] = [], who = vault, target = vault) => new xdr.SorobanAuthorizationEntry({
  credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(new xdr.SorobanAddressCredentials({
    address: new Address(who).toScAddress(), nonce: 1n, signatureExpirationLedger: 0, signature: xdr.ScVal.scvVoid(),
  })),
  rootInvocation: new xdr.SorobanAuthorizedInvocation({
    function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
      new xdr.InvokeContractArgs({ contractAddress: new Address(target).toScAddress(), functionName: fn, args })),
    subInvocations: [],
  }),
});
const sign = (e: xdr.SorobanAuthorizationEntry, lane: "vault-classical" | "vault-pq" | "vault-both") =>
  signAuth([e], { vault, allow, lane, signers, validUntil: 100 });
/** [classical entries, pq entries] as {id, sig} */
const lanes = (signed: any) => (signed.credentials.address.signature.value as any[]).map((m) =>
  (m.val.value as any[]).map((s) => ({ id: Buffer.from(s.value[0].val.value.value).toString("hex"), sig: Buffer.from(s.value[1].val.value.value) })));

describe("signAuth", () => {
  it("fills exactly the lanes the step asks for", async () => {
    for (const [lane, classical, pq] of [["vault-classical", 1, 0], ["vault-pq", 0, 1], ["vault-both", 1, 1]] as const) {
      const [c, p] = lanes((await sign(entry("add_signer"), lane))[0]);
      expect([c!.length, p!.length]).toEqual([classical, pq]);
      if (pq) expect(p![0]!.sig.length).toBe(ml_dsa65.lengths.signature);
    }
  });
  it("signs a canary with the key it names, even the spare", async () => {
    const id = signerId(2, Buffer.from(signers.spare!.publicKey));
    const [, p] = lanes((await sign(entry("record_canary", [xdr.ScVal.scvBytes(Buffer.from(id, "hex"))]), "vault-pq"))[0]);
    expect(p![0]!.id).toBe(id);
  });
  it("refuses another address, another contract, another function or an unknown canary key", async () => {
    for (const bad of [entry("add_signer", [], other), entry("add_signer", [], vault, other), entry("transfer"), entry("upgrade"),
      entry("record_canary", [xdr.ScVal.scvBytes(Buffer.alloc(32, 9))])]) {
      await expect(sign(bad, "vault-both")).rejects.toThrow(SigningRefused);
    }
  });
});

describe("signAndSend", () => {
  const wallet = signers.wallet;
  const unsigned = (source = wallet.publicKey()) =>
    new TransactionBuilder(new Account(source, "1"), { fee: "100", networkPassphrase: Networks.TESTNET })
      .addOperation(Operation.invokeContractFunction({ contract: vault, function: "add_signer", args: [], auth: [entry("add_signer")] }))
      .setTimeout(60).build().toXDR();
  const server = (ok: boolean) => {
    const log: string[] = [];
    return { log, s: {
      getLatestLedger: async () => ({ sequence: 10 }),
      getAccount: async () => new Account(wallet.publicKey(), "1"),
      simulateTransaction: async (_tx: unknown, _a: unknown, mode: string) => (log.push(mode), ok
        ? { _parsed: true, transactionData: new SorobanDataBuilder(), minResourceFee: "100", latestLedger: 10, events: [] }
        : { _parsed: true, error: "Error(Auth, InvalidAction)", latestLedger: 10, events: [] }),
      sendTransaction: async () => (log.push("send"), { status: "PENDING", hash: "abc" }),
      pollTransaction: async () => ({ status: "SUCCESS" }),
    } as any };
  };
  const req = { unsignedXdr: unsigned(), wallet, vault: { id: vault, allow, lane: "vault-classical" as const, signers } };

  it("enforces the auth in simulation, then sends", async () => {
    const t = server(true);
    expect(await signAndSend(t.s, req)).toEqual({ hash: "abc" });
    expect(t.log).toEqual(["enforce", "send"]);
  });
  it("sends nothing when the chain rejects the signatures", async () => {
    const t = server(false);
    await expect(signAndSend(t.s, req)).rejects.toThrow(SimulationRejected);
    expect(t.log).toEqual(["enforce"]);
  });
  it("refuses a transaction from another account, or a vault signature where none is expected", async () => {
    await expect(signAndSend(server(true).s, { ...req, unsignedXdr: unsigned(Keypair.random().publicKey()) })).rejects.toThrow(SigningRefused);
    await expect(signAndSend(server(true).s, { unsignedXdr: unsigned(), wallet })).rejects.toThrow(SigningRefused);
  });
});

describe("buildProof signatures", () => {
  it("verify against the payload, with the vault's context string", () => {
    const payload = new Uint8Array(32).fill(7);
    const [c, p] = (buildProof(payload, "vault-both", signers) as any).value.map((m: any) => m.val.value[0].value[1].val.value.value);
    expect((signers.wallet as Keypair).verify(Buffer.from(payload), Buffer.from(c))).toBe(true);
    expect(ml_dsa65.verify(p, payload, signers.main.publicKey, { context: new TextEncoder().encode("bulwark/v1") })).toBe(true);
  });
});

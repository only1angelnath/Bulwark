import { Address, Keypair, StrKey, xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { parsePlanRequest } from "./planner.js";
import { pqKeyFromSeed, signAuth } from "./signing.js";
import { toStroops } from "./vault-send.js";

const id = (n: number) => StrKey.encodeContract(Buffer.alloc(32, n));
const signers = { wallet: Keypair.random(), main: pqKeyFromSeed(new Uint8Array(32).fill(1)) };
const num = (n: number) => xdr.ScVal.scvU32(n);
const entry = (n: number) => new xdr.SorobanAuthorizationEntry({
  credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(new xdr.SorobanAddressCredentials({
    address: new Address(id(1)).toScAddress(), nonce: xdr.Int64.fromString("1"), signatureExpirationLedger: 0, signature: xdr.ScVal.scvVoid(),
  })),
  rootInvocation: new xdr.SorobanAuthorizedInvocation({
    function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
      new xdr.InvokeContractArgs({ contractAddress: new Address(id(2)).toScAddress(), functionName: "transfer", args: [num(n)] })),
    subInvocations: [],
  }),
});
const sign = (n: number) => signAuth([entry(n)], { vault: id(1), allow: { contract: id(2), functions: ["transfer"], args: [num(5).toXdr("base64")] }, lane: "vault-both", signers, validUntil: 9 });

describe("send from vault", () => {
  it("signs only the exact arguments asked for", async () => {
    await expect(sign(5)).resolves.toHaveLength(1);
    await expect(sign(500)).rejects.toThrow("different amount or receiver");
  });
  it("reads amounts exactly", () => {
    expect(toStroops("1.5")).toBe(15_000_000n);
    for (const bad of ["0", "-1", "1e3", "1.00000001", ""]) expect(() => toStroops(bad)).toThrow();
  });
  it("accepts the plan request the web page builds", () => {
    const key = Buffer.from(signers.main.publicKey).toString("hex");
    expect(() => parsePlanRequest({ from: signers.wallet.publicKey(), pqPublicKey: key, sparePqPublicKey: key.replace(/^../, "00") })).not.toThrow();
  });
});

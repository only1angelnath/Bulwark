import { Address, Keypair, StrKey, xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { pqKeyFromSeed, signAuth, SigningRefused, type ExternalWallet } from "./signing.js";

const vault = StrKey.encodeContract(Buffer.alloc(32, 7));
const key = Keypair.random();
const main = pqKeyFromSeed(new Uint8Array(32).fill(1));
const entry = () => new xdr.SorobanAuthorizationEntry({
  credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(new xdr.SorobanAddressCredentials({
    address: new Address(vault).toScAddress(), nonce: xdr.Int64.fromString("1"), signatureExpirationLedger: 0, signature: xdr.ScVal.scvVoid(),
  })),
  rootInvocation: new xdr.SorobanAuthorizedInvocation({
    function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
      new xdr.InvokeContractArgs({ contractAddress: new Address(vault).toScAddress(), functionName: "add_signer", args: [] })),
    subInvocations: [],
  }),
});
const wallet = (signer: Keypair): ExternalWallet => ({
  publicKey: () => key.publicKey(),
  rawPublicKey: () => key.rawPublicKey(),
  signPayload: async (_preimage, payload) => signer.sign(Buffer.from(payload)),
  signTransaction: async (x) => x,
});
const run = (w: Keypair | ExternalWallet) => signAuth([entry()], { vault, allow: { contract: vault, functions: ["add_signer"] }, lane: "vault-classical", signers: { wallet: w, main }, validUntil: 100 });

describe("external wallet", () => {
  it("produces the same authorization as a local key", async () => {
    expect((await run(wallet(key)))[0]!.toXdr("base64")).toBe((await run(key))[0]!.toXdr("base64"));
  });
  it("refuses a signature from another account", async () => {
    await expect(run(wallet(Keypair.random()))).rejects.toThrow(SigningRefused);
  });
});

describe("address-bound entries", () => {
  it("asks the wallet for the classic format", async () => {
    const bound = new xdr.SorobanAuthorizationEntry({
      credentials: xdr.SorobanCredentials.sorobanCredentialsAddressV2((entry() as any).credentials.address),
      rootInvocation: entry().rootInvocation,
    });
    let asked = "";
    const spy: ExternalWallet = { ...wallet(key), signPayload: async (preimage, payload) => {
      asked = xdr.HashIdPreimage.fromXdr(preimage, "base64").type;
      return key.sign(Buffer.from(payload));
    } };
    const [signed] = await signAuth([bound], { vault, allow: { contract: vault, functions: ["add_signer"] }, lane: "vault-classical", signers: { wallet: spy, main }, validUntil: 100 });
    expect(asked).toBe("envelopeTypeSorobanAuthorization");
    expect((signed as any).credentials.type).toBe("sorobanCredentialsAddress");
  });
});

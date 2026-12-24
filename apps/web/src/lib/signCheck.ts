import type * as Sdk from '@stellar/stellar-sdk'

type Lib = Pick<typeof Sdk, 'Address' | 'Keypair' | 'Networks' | 'hash' | 'xdr'>
type Reply = { signedAuthEntry: unknown; error?: unknown }

/** Does the wallet's signature over an authorization preimage verify against sha256(preimage)? */
export async function checkFreighterSignature(sdk: Lib, address: string, sign: (entry: string) => Promise<Reply>) {
  const { Address, Keypair, Networks, hash, xdr } = sdk
  const contract = new Address('CCIQ77MALSDDF5MAHI2J7L6B7LA7TVJAX4YCUYVH4INTUWJ2FUHWFCGH').toScAddress()
  const preimage = xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
    new xdr.HashIdPreimageSorobanAuthorization({
      networkId: hash(Networks.TESTNET),
      nonce: xdr.Int64.fromString(String(Date.now())),
      signatureExpirationLedger: 1,
      invocation: new xdr.SorobanAuthorizedInvocation({
        function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
          new xdr.InvokeContractArgs({ contractAddress: contract, functionName: 'bulwark_signing_test', args: [] })),
        subInvocations: [],
      }),
    }),
  )
  const bytes = preimage.toXdr()
  const reply = await sign(preimage.toXdr('base64'))
  if (reply.error || !reply.signedAuthEntry) throw new Error(`Freighter did not sign: ${JSON.stringify(reply.error ?? null)}`)

  const raw = reply.signedAuthEntry
  const signature = typeof raw === 'string'
    ? Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))
    : Uint8Array.from((raw as { data?: number[] }).data ?? (raw as number[]))
  const key = Keypair.fromPublicKey(address)
  const overHash = signature.length === 64 && key.verify(hash(bytes), signature as never)
  return `${overHash ? 'PASS' : 'FAIL'}: signature length ${signature.length}, reply type ${typeof raw}, verifies over sha256(preimage): ${overHash}`
}

import { getNetworkDetails, requestAccess, signAuthEntry, signTransaction } from '@stellar/freighter-api'
import { Keypair, Networks } from '@stellar/stellar-sdk'
import type { ExternalWallet } from '@bulwark/core'

export async function connectFreighter(): Promise<ExternalWallet> {
  const access = await requestAccess()
  if (access.error || !access.address) throw new Error('Freighter did not connect. Install it from freighter.app and approve the request.')
  if ((await getNetworkDetails()).network !== 'TESTNET') throw new Error('Switch Freighter to Testnet, then try again.')
  const address = access.address
  localStorage.removeItem('bulwark-signed-out')
  window.dispatchEvent(new CustomEvent('bulwark-wallet', { detail: address }))
  const options = { networkPassphrase: Networks.TESTNET, address }
  return {
    publicKey: () => address,
    rawPublicKey: () => Keypair.fromPublicKey(address).rawPublicKey(),
    async signPayload(preimage) {
      const reply = await signAuthEntry(preimage, options)
      if (reply.error || !reply.signedAuthEntry) throw new Error('You did not approve the signature.')
      return Uint8Array.from(atob(String(reply.signedAuthEntry)), (c) => c.charCodeAt(0))
    },
    async signTransaction(tx) {
      const reply = await signTransaction(tx, options)
      if (reply.error || !reply.signedTxXdr) throw new Error('You did not approve the transaction.')
      return reply.signedTxXdr
    },
  }
}

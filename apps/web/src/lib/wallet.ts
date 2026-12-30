/**
 * One wallet interface for the whole app. Desktop uses the Freighter extension, unchanged.
 * Phones have no extensions, so they reach the Freighter (Varial) app through WalletConnect.
 * Replies have the same shape as @stellar/freighter-api.
 */
import * as extension from '@stellar/freighter-api'
import * as mobile from './mobileWallet'

const onPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

export const isConnected = () => (onPhone() ? Promise.resolve({ isConnected: true }) : extension.isConnected())
export const getAddress = () => (onPhone() ? mobile.getAddress() : extension.getAddress())
export const requestAccess = () => (onPhone() ? mobile.requestAccess() : extension.requestAccess())
export const getNetworkDetails = () => (onPhone() ? Promise.resolve({ network: 'TESTNET' }) : extension.getNetworkDetails())

export const signTransaction: typeof extension.signTransaction = (xdr, options) =>
  onPhone() ? mobile.signTransaction(xdr) : extension.signTransaction(xdr, options)

export async function signAuthEntry(preimage: string, options: { networkPassphrase: string; address: string }) {
  return onPhone() ? mobile.signAuthEntry(preimage) : extension.signAuthEntry(preimage, options)
}

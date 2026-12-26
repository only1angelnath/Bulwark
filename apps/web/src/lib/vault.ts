import './polyfill'
import { useEffect, useState } from 'react'
import { GUARD_VAULT_WASM_HASH, OLD_VAULT_WASM_HASHES, fetchClassicAccount, testnetPlanChain, vaultAddress, type RecoveryKeys, type VaultStatus } from '@bulwark/core'
import { Asset, Networks, rpc } from '@stellar/stellar-sdk'

const HORIZON = 'https://horizon-testnet.stellar.org'
export const server = new rpc.Server('https://soroban-testnet.stellar.org')
export const chain = testnetPlanChain(server, HORIZON)

export type Holding = { code: string; issuer?: string; wallet: bigint; spendable: bigint; vault: bigint }
export type VaultView = { id: string; code: 'none' | 'current' | 'old' | 'foreign'; status: VaultStatus | null; protected: boolean; holdings: Holding[] }

const units = (amount?: string) => BigInt((amount ?? '0').replace('.', ''))
export const show = (n: bigint) => {
  const fraction = String(n % 10_000_000n).padStart(7, '0').replace(/0+$/, '')
  return `${n / 10_000_000n}${fraction ? `.${fraction}` : ''}`
}

async function loadVault(owner: string): Promise<VaultView> {
  const id = vaultAddress(owner)
  const hash = await chain.wasmHash(id)
  const code = !hash ? 'none' : hash === GUARD_VAULT_WASM_HASH ? 'current' : OLD_VAULT_WASM_HASHES.includes(hash) ? 'old' : 'foreign'
  const status = code === 'current' || code === 'old' ? await chain.vaultStatus(id) : null
  const account = await fetchClassicAccount(HORIZON, owner)
  const holdings = await Promise.all(account.balances.filter((b) => !b.liquidityPool).map(async (b) => {
    const asset = b.issuer ? new Asset(b.code, b.issuer) : Asset.native()
    const held = hash ? (await server.getSACBalance(id, asset, Networks.TESTNET)).balanceEntry?.amount : undefined
    const wallet = units(b.balance)
    // Keep the network reserve and 5 XLM for fees in the wallet.
    const keep = b.issuer ? 0n : BigInt(2 + (account.subentries ?? 0)) * 5_000_000n + 50_000_000n
    const free = wallet - units(b.sellingLiabilities) - keep
    return { code: b.code, issuer: b.issuer ?? undefined, wallet, spendable: free > 0n ? free : 0n, vault: BigInt(held ?? 0) }
  }))
  const locked = status?.phase === 'Strict' || status?.phase === 'PqOnly'
  return { id, code, status, protected: code === 'current' && locked, holdings }
}

export function useVault(owner: string) {
  const [state, setState] = useState<{ owner: string; view?: VaultView; error?: string }>({ owner: '' })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!owner) return
    let live = true
    loadVault(owner)
      .then((view) => { if (live) setState({ owner, view }) })
      .catch(() => { if (live) setState({ owner, error: 'Could not read the network. Press Refresh.' }) })
    return () => { live = false }
  }, [owner, tick])
  const mine = state.owner === owner ? state : undefined
  return { view: mine?.view, error: mine?.error, reload: () => setTick((t) => t + 1) }
}

// Unlocked keys live in memory only, for 15 minutes.
let session: { owner: string; keys: RecoveryKeys; until: number } | null = null
export const unlockedKeys = (owner: string) => (session && session.owner === owner && Date.now() < session.until ? session.keys : null)
export const keepUnlocked = (owner: string, keys: RecoveryKeys) => { session = { owner, keys, until: Date.now() + 15 * 60_000 } }
export const lock = () => { session = null }

// Opt-in: the file stays encrypted, so the passphrase is still needed.
const slot = (owner: string) => `bulwark-recovery:${owner}`
export const savedFile = (owner: string) => localStorage.getItem(slot(owner)) ?? ''
export const rememberFile = (owner: string, file: string) => localStorage.setItem(slot(owner), file)
export const forgetFile = (owner: string) => localStorage.removeItem(slot(owner))

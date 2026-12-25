import '../../lib/polyfill'
import { useEffect, useState } from 'react'
import { getAddress, requestAccess } from '@stellar/freighter-api'
import { vaultAddress } from '@bulwark/core'
import { Asset, Networks, rpc } from '@stellar/stellar-sdk'
import { Link, useSearchParams } from 'react-router-dom'
import { card } from './ContractLookup'

const server = new rpc.Server('https://soroban-testnet.stellar.org')
type Line = { asset_code?: string; asset_issuer?: string }

/** Finds the connected wallet's own vault and what it holds. Read-only: nothing is signed. */
export default function MyVault() {
  const [params, setParams] = useSearchParams()
  const [owner, setOwner] = useState('')
  const [exists, setExists] = useState<boolean | null>(null)
  const [balances, setBalances] = useState<string[]>([])
  const [error, setError] = useState('')
  const vault = owner ? vaultAddress(owner) : ''
  const viewing = params.get('id')

  useEffect(() => {
    if (!localStorage.getItem('bulwark-signed-out')) getAddress().then((r) => setOwner(r.address || '')).catch(() => {})
    const connected = (event: Event) => setOwner((event as CustomEvent<string>).detail)
    window.addEventListener('bulwark-wallet', connected)
    return () => window.removeEventListener('bulwark-wallet', connected)
  }, [])

  useEffect(() => {
    if (!owner) return
    let current = true
    async function load() {
      const id = vaultAddress(owner)
      try {
        await server.getContractInstance(id)
      } catch (e) {
        if ((e as { code?: number }).code !== 404) throw e
        if (current) setExists(false)
        return
      }
      const account = await (await fetch(`https://horizon-testnet.stellar.org/accounts/${owner}`)).json()
      const assets = ((account.balances ?? []) as Line[]).filter((b) => b.asset_issuer).map((b) => new Asset(b.asset_code!, b.asset_issuer))
      const held = await Promise.all([Asset.native(), ...assets].map(async (asset) => {
        const reply = await server.getSACBalance(id, asset, Networks.TESTNET)
        return `${(Number(reply.balanceEntry?.amount ?? 0) / 1e7).toLocaleString('en-US', { maximumFractionDigits: 7 })} ${asset.code}`
      }))
      if (current) { setExists(true); setBalances(held) }
    }
    load().catch(() => { if (current) setError('Could not read your vault. Refresh to try again.') })
    return () => { current = false }
  }, [owner])

  useEffect(() => {
    if (exists && !viewing) setParams({ id: vault }, { replace: true })
  }, [exists, viewing, vault, setParams])

  async function connect() {
    const reply = await requestAccess()
    if (reply.error || !reply.address) return setError('Your wallet did not connect.')
    localStorage.removeItem('bulwark-signed-out')
    window.dispatchEvent(new CustomEvent('bulwark-wallet', { detail: reply.address }))
  }

  return (
    <section className={`${card} mb-5 space-y-3 text-[var(--ink)]`}>
      <h2 className="font-semibold">My vault</h2>
      {!owner && <button type="button" onClick={() => void connect()} className="rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white">Connect wallet to find it</button>}
      {owner && exists === null && !error && <p className="text-sm">Looking for your vault…</p>}
      {exists === false && <p className="text-sm">This wallet has no vault yet.</p>}
      {exists && (
        <>
          <p className="break-all font-mono text-xs">{vault}</p>
          <ul className="flex flex-wrap gap-4 text-lg font-semibold">{balances.map((b) => <li key={b}>{b}</li>)}</ul>
        </>
      )}
      {owner && exists !== null && <Link to="/dashboard/protect" className="inline-block rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white">{exists ? 'Send from my vault' : 'Create my vault'}</Link>}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    </section>
  )
}

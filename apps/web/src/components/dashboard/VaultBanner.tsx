import { Link } from 'react-router-dom'
import { show, useVault } from '../../lib/vault'
import { card } from './ContractLookup'

const link = 'inline-block rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white'

export function VaultBanner({ address }: { address: string }) {
  const { view } = useVault(address)
  if (!view || view.code === 'none' || view.code === 'foreign') return null
  return (
    <section className={`${card} space-y-3 text-[var(--ink)]`}>
      <h2 className="font-semibold">
        {view.code === 'old' ? 'Your vault needs a security update' : view.protected ? `This account has a ${view.status?.phase} vault` : 'Vault setup is not finished'}
      </h2>
      {view.protected && (
        <ul className="space-y-1 text-sm">
          {view.holdings.map((h) => <li key={`${h.code}${h.issuer}`}><strong>{h.code}</strong>: {show(h.vault)} in the vault, {show(h.wallet)} still in the wallet</li>)}
        </ul>
      )}
      <p className="text-sm text-[var(--ink-2)]">The score below is for the wallet itself. Whatever stays in the wallet can still be moved by one key.</p>
      <Link to={`/dashboard/protect?account=${address}`} className={link}>Manage my vault</Link>
    </section>
  )
}

export function NextStep({ address }: { address: string }) {
  const { view, error } = useVault(address)
  if (!view && !error) return null
  const label = !view || view.code === 'none' ? 'Protect this account' : view.protected ? 'Move more into my vault' : 'Finish or update my vault'
  return <Link to={`/dashboard/protect?account=${address}`} className={`mt-3 ${link}`}>{label} →</Link>
}

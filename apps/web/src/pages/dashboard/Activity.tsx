import { card } from '../../components/dashboard/ContractLookup'
import { readHistory } from '../../lib/history'

export default function Activity() {
  const entries = readHistory()

  return (
    <div className="space-y-5 text-[var(--ink)]">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Activity</h1>
        <p className="mt-2 text-sm text-[var(--ink-2)]">Lookups made in this browser. Nothing is stored on a server by this page.</p>
      </header>

      {entries.length === 0 && <p className={card}>No lookups yet. Run a scan, audit or vault read.</p>}

      {entries.map((entry) => (
        <article key={`${entry.at}-${entry.address}`} className={card}>
          <p className="text-sm font-semibold"><span className="capitalize">{entry.kind}</span> · {entry.summary}</p>
          <p className="mt-1 break-all font-mono text-xs text-[var(--ink-3)]">{entry.address}</p>
          <p className="mt-1 text-xs text-[var(--ink-3)]">{new Date(entry.at).toLocaleString()}</p>
        </article>
      ))}
    </div>
  )
}

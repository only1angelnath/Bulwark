import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { nextExample } from '../../lib/examples'

export const card = 'rounded-2xl border border-[var(--ink-3)]/15 bg-[var(--surface)] p-5 sm:p-6'

type Props<T> = {
  title: string
  intro: string
  action: string
  examples: string[][]
  /** Extra buttons beside "Use example". clear() removes the result on screen. */
  actions?: (clear: () => void) => ReactNode
  panel?: ReactNode
  load: (id: string) => Promise<T>
  children: (result: T) => ReactNode
}

export default function ContractLookup<T>({ title, intro, action, examples, actions, panel, load, children }: Props<T>) {
  const [params] = useSearchParams()
  const linked = params.get('id')?.trim() ?? ''
  const [id, setId] = useState(linked)
  const [result, setResult] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(Boolean(linked))

  // Run straight away when another page links here with an address.
  useEffect(() => {
    if (!linked) return
    let current = true
    load(linked)
      .then((data) => { if (current) setResult(data) })
      .catch((err) => { if (current) setError(err instanceof Error ? err.message : 'Unable to reach the Bulwark API.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [linked, load])

  async function run(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    try {
      setResult(await load(id.trim()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the Bulwark API.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5 text-[var(--ink)]">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-[var(--ink-2)]">{intro}</p>
      </header>

      <form onSubmit={run} className={card}>
        <label htmlFor="contract-id" className="text-sm font-medium">Testnet contract address (C…)</label>
        <input
          id="contract-id"
          value={id}
          onChange={(event) => setId(event.target.value)}
          required
          disabled={loading}
          autoComplete="off"
          spellCheck={false}
          className="mt-2 w-full rounded-xl border border-[var(--ink-3)]/15 bg-[var(--surface-2)] px-4 py-3 font-mono text-sm outline-none focus:border-[var(--pq)]"
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={loading || !id.trim()} className="rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
            {loading ? 'Reading testnet…' : action}
          </button>
          <button type="button" disabled={loading} onClick={() => { setId(nextExample(examples, id.trim())); setResult(null); setError('') }} className="rounded-xl bg-[var(--surface-2)] px-4 py-3 text-sm font-medium text-[var(--ink-2)]">
            Use example
          </button>
          {actions?.(() => { setResult(null); setError('') })}
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      </form>

      {panel}

      {result && children(result)}
      {result && (
        <a
          href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(result, null, 2))}`}
          download="bulwark-report.json"
          className="inline-block rounded-xl bg-[var(--surface-2)] px-4 py-3 text-sm font-medium text-[var(--ink-2)]"
        >
          Download report (JSON)
        </a>
      )}
    </div>
  )
}

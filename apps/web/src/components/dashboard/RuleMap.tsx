import type { RuleNode } from '@bulwark/core'

/** One row per context rule: what it covers, who can sign, and whether ML-DSA can be skipped. */
export default function RuleMap({ rules }: { rules: RuleNode[] }) {
  if (!rules.length) return null
  return (
    <section className="rounded-2xl border border-[var(--ink-3)]/20 bg-[var(--surface)] p-5 sm:p-6">
      <h3 className="text-lg font-semibold">Rule map</h3>
      <p className="mb-4 text-sm text-[var(--ink-3)]">Any red path lets an action through without the post-quantum key.</p>
      <ul className="space-y-3">
        {rules.map((rule) => {
          const tone = rule.requiresPq ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-red-500/50 bg-red-500/10'
          return (
            <li key={rule.id} className="grid items-center gap-2 text-sm md:grid-cols-[1fr_auto_1.4fr_auto_1fr]">
              <div className="rounded-xl border border-[var(--ink-3)]/25 p-3"><strong className="block">Rule #{rule.id}{rule.name && ` · ${rule.name}`}</strong><span className="text-[var(--ink-3)]">{rule.contextType === 'Default' ? 'Any action' : rule.contextType === 'CallContract' ? 'Calls to one contract' : 'Contract creation'}</span></div>
              <span aria-hidden className="text-center max-md:rotate-90">→</span>
              <div className="flex flex-wrap gap-2 rounded-xl border border-[var(--ink-3)]/25 p-3">
                {rule.signers.map((s, i) => <span key={i} title={s.label} className={`rounded-full border px-3 py-1 text-xs ${s.kind === 'pq' ? 'border-emerald-500/60' : 'border-amber-500/60'}`}>{s.kind === 'pq' ? 'ML-DSA' : s.kind === 'classical' ? 'Classical' : 'Unknown'}</span>)}
                {rule.policies.length > 0 && <span className="rounded-full border border-[var(--ink-3)]/40 px-3 py-1 text-xs">+ policy</span>}
              </div>
              <span aria-hidden className="text-center max-md:rotate-90">→</span>
              <div className={`rounded-xl border p-3 font-semibold ${tone}`}>{rule.requiresPq ? 'Needs ML-DSA' : 'Can skip ML-DSA'}{rule.expiresAtLedger !== null && <span className="block text-xs font-normal">Expires at ledger {rule.expiresAtLedger}</span>}</div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

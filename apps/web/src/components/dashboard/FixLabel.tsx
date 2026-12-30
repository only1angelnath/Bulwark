/** Says who can act on a finding, so it is clear what Bulwark can and cannot do. */
const LABELS = {
  here: ['Fix in Bulwark', 'text-emerald-600 border-emerald-500/50'],
  issuer: ['Needs the asset issuer', 'text-amber-600 border-amber-500/50'],
  manual: ['Needs a manual change', 'text-[var(--ink-3)] border-[var(--ink-3)]/40'],
} as const

export type FixKind = keyof typeof LABELS

export default function FixLabel({ kind }: { kind: FixKind }) {
  const [text, tone] = LABELS[kind]
  return <span className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${tone}`}>{text}</span>
}

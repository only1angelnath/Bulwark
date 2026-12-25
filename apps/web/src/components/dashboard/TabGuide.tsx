import { Link, useLocation } from 'react-router-dom'

/** One plain sentence on each tab: what it is for and what to do next. */
const guides: Record<string, { text: string; to?: string; action?: string }> = {
  '/dashboard': { text: 'Start by checking how exposed your account is, then protect it.', to: '/dashboard/scanner', action: 'Check my account' },
  '/dashboard/scanner': { text: 'Paste a Testnet account address (starts with G), or connect your wallet at the top. Checking is read-only.' },
  '/dashboard/auditor': { text: 'For smart accounts (address starts with C): finds any way in that skips the post-quantum key. No address? Press Use example.' },
  '/dashboard/protect': { text: 'Moves your Testnet funds into a vault and lets you send them back. Have your wallet set to Testnet.' },
  '/dashboard/vault': { text: 'Shows how protected a vault is. “Strict” means every payment needs both keys.', to: '/dashboard/protect', action: 'Create or use my vault' },
  '/dashboard/activity': { text: 'Your recent lookups, saved only in this browser.' },
}

export default function TabGuide() {
  const guide = guides[useLocation().pathname.replace(/\/$/, '')]
  if (!guide) return null
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pq)]/20 bg-[var(--pq)]/10 p-4 text-sm text-[var(--ink)]">
      <p>{guide.text}</p>
      {guide.to && (
        <Link to={guide.to} className="rounded-xl bg-[var(--pq)] px-4 py-2 font-semibold text-white">{guide.action}</Link>
      )}
    </div>
  )
}

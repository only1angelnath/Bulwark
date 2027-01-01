import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="text-sm text-[var(--ink-2)]">There is nothing at this address.</p>
      <div className="flex gap-3">
        <Link to="/" className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-semibold">Home</Link>
        <Link to="/dashboard" className="rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white">Open dashboard</Link>
      </div>
    </div>
  )
}

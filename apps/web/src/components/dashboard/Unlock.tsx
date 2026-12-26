import { useState } from 'react'
import { forgetFile, savedFile } from '../../lib/vault'

const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 text-sm'

type Props = { owner: string; busy: boolean; onOpen: (file: string, passphrase: string, remember: boolean) => Promise<void> }

export default function Unlock({ owner, busy, onOpen }: Props) {
  const [stored, setStored] = useState(() => savedFile(owner))
  const [file, setFile] = useState('')
  const [pass, setPass] = useState('')
  const [keep, setKeep] = useState(false)
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void onOpen(stored || file, pass, keep).then(() => setPass('')) }}>
      {stored ? (
        <p className="text-sm">Recovery file saved in this browser. <button type="button" className="underline" onClick={() => { forgetFile(owner); setStored('') }}>Forget it</button></p>
      ) : (
        <label className="block text-sm">Your recovery file (in Downloads, bulwark-recovery-…json)
          <input type="file" accept=".json,application/json" className="mt-2 block" onChange={(e) => void e.target.files?.[0]?.text().then(setFile)} />
        </label>
      )}
      <input type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Passphrase" autoComplete="current-password" />
      {!stored && (
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Remember my file on this device, so next time I only type the passphrase. Not for shared computers.</label>
      )}
      <button type="submit" className="rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" disabled={busy || !pass || !(stored || file)}>{busy ? 'Working…' : 'Unlock'}</button>
    </form>
  )
}

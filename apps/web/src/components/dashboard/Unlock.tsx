import { useState } from 'react'
import { Upload } from 'lucide-react'
import { forgetFile, savedFile } from '../../lib/vault'

const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 text-sm'

type Props = { owner: string; busy: boolean; onOpen: (file: string, passphrase: string, remember: boolean) => Promise<void>; ignoreSaved?: boolean }

export default function Unlock({ owner, busy, onOpen, ignoreSaved }: Props) {
  const [stored, setStored] = useState(() => (ignoreSaved ? '' : savedFile(owner)))
  const [file, setFile] = useState('')
  const [pass, setPass] = useState('')
  const [keep, setKeep] = useState(false)
  const [name, setName] = useState('')
  const pick = (chosen?: File) => {
    if (!chosen) return
    setName(chosen.name)
    void chosen.text().then(setFile)
  }
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void onOpen(stored || file, pass, keep).then(() => setPass('')) }}>
      {stored ? (
        <p className="text-sm">Recovery file saved in this browser. <button type="button" className="underline" onClick={() => { forgetFile(owner); setStored('') }}>Forget it</button></p>
      ) : (
        <label
          className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[var(--pq)]/40 bg-[var(--surface-2)] p-6 text-center text-sm focus-within:border-[var(--pq)]"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
        >
          <Upload size={24} className="text-[var(--pq)]" />
          <span className="break-all font-semibold">{name || 'Click to upload your recovery file'}</span>
          <span className="text-[var(--ink-3)]">{name ? 'Click to choose a different one' : 'or drag it here'}</span>
          <input type="file" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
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

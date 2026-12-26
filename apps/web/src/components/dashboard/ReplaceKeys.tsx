import { useState } from 'react'
import { Buffer } from 'buffer'
import { createRecovery, openRecovery, signerId, type RecoveryKeys } from '@bulwark/core'
import { card } from './ContractLookup'
import Unlock from './Unlock'

const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 text-sm'
const button = 'rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50'
const idOf = (keys: RecoveryKeys) => signerId(2, Buffer.from(keys.main.publicKey))

type Props = {
  owner: string
  busy: boolean
  current: RecoveryKeys
  unfinished: boolean
  act: (work: () => Promise<void>) => Promise<void>
  onReplace: (next: RecoveryKeys, remember: string) => Promise<void>
}

export default function ReplaceKeys({ owner, busy, current, unfinished, act, onReplace }: Props) {
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [next, setNext] = useState<{ keys: RecoveryKeys; remember: string } | null>(null)

  const download = () => act(async () => {
    if (pass !== again) throw new Error('The two passphrases are not the same.')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([await createRecovery(owner, pass)], { type: 'application/json' }))
    link.download = `bulwark-recovery-new-${owner.slice(0, 6)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setPass('')
    setAgain('')
  })

  const open = (file: string, passphrase: string, remember: boolean) => act(async () => {
    const keys = await openRecovery(file, passphrase, owner)
    if (!unfinished && idOf(keys) === idOf(current)) throw new Error('That is your current file. Choose the new one.')
    setNext({ keys, remember: remember ? file : '' })
  })

  return (
    <details className={card} open={unfinished || undefined}>
      <summary className="cursor-pointer font-semibold">Replace my recovery file</summary>
      <div className="mt-3 space-y-3 text-sm">
        <p>Do this if someone may have seen your file or passphrase. New keys go on your vault and the old ones are removed. <strong>Keep the old file until you see “Done”.</strong></p>
        {unfinished && <p className="text-amber-500">A replacement is not finished, so old keys still work. Choose your new file below to finish.</p>}
        {!unfinished && !next && (
          <>
            <input type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="New passphrase (12 characters or more)" autoComplete="new-password" />
            <input type="password" className={field} value={again} onChange={(e) => setAgain(e.target.value)} placeholder="Repeat the new passphrase" autoComplete="new-password" />
            <button type="button" className={button} disabled={busy || pass.length < 12} onClick={download}>1. Download a new recovery file</button>
          </>
        )}
        {!next && (
          <>
            <p className="font-semibold">2. Open the new file, to prove it works</p>
            <Unlock owner={owner} busy={busy} onOpen={open} ignoreSaved />
          </>
        )}
        {next && (
          <>
            <p>Your wallet will ask you to approve about nine times. Keep this page open.</p>
            <button type="button" className={button} disabled={busy} onClick={() => void act(() => onReplace(next.keys, next.remember))}>{busy ? 'Working…' : '3. Replace my keys'}</button>
          </>
        )}
      </div>
    </details>
  )
}

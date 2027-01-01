import '../../lib/polyfill'
import { useEffect, useState } from 'react'
import { buildRemoveRuleTx, canWalletFix, fixWithWallet } from '@bulwark/core'
import { connectFreighter } from '../../lib/freighter'
import { getAddress } from '@stellar/freighter-api'
import { rpc } from '@stellar/stellar-sdk'

const server = new rpc.Server('https://soroban-testnet.stellar.org')
const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 font-mono text-xs'
const button = 'rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50'

export default function FixTx({ contract, ruleId }: { contract: string; ruleId: number }) {
  const [payer, setPayer] = useState('')
  const [built, setBuilt] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('bulwark-signed-out')) getAddress().then((r) => setPayer((typed) => typed || r.address || '')).catch(() => {})
  }, [])

  const [canSign, setCanSign] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [signing, setSigning] = useState(false)
  const [sentTx, setSentTx] = useState('')

  useEffect(() => {
    let current = true
    const check = () => {
      if (localStorage.getItem('bulwark-signed-out')) return
      getAddress()
        .then((r) => (r.address ? canWalletFix(server, r.address, contract, ruleId) : false))
        .then((ok) => { if (current) setCanSign(ok) })
        .catch(() => {})
    }
    check()
    window.addEventListener('bulwark-wallet', check)
    return () => { current = false; window.removeEventListener('bulwark-wallet', check) }
  }, [contract, ruleId])

  async function signAndSendFix() {
    setSigning(true)
    setNote('')
    try {
      setSentTx(await fixWithWallet(server, await connectFreighter(), contract, ruleId))
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'The fix was not sent.')
    }
    setSigning(false)
  }

  async function prepare() {
    setBusy(true)
    setNote('')
    try {
      setBuilt(await buildRemoveRuleTx(server, payer.trim(), contract, ruleId))
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not prepare the transaction.')
    }
    setBusy(false)
  }

  return (
    <div className="mt-3 space-y-3 text-sm">
      <p><strong>Before you use it:</strong> prove your ML-DSA key can sign for this account. This removes rule #{ruleId}. Nothing is sent unless you sign it.</p>
      {sentTx ? (
        <p role="status"><strong>Fix sent.</strong> <a className="underline" href={`https://stellar.expert/explorer/testnet/tx/${sentTx}`} target="_blank" rel="noreferrer">View the transaction</a>, then press Audit account again.</p>
      ) : canSign ? (
        <div className="space-y-3 rounded-xl border border-[var(--pq)]/40 p-4">
          <label className="flex gap-2"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /> <span>I understand that afterwards this account needs its ML-DSA key. If that key is lost or has never signed, the account can be locked for good.</span></label>
          <button type="button" className={button} disabled={!agreed || signing} onClick={() => void signAndSendFix()}>{signing ? 'Waiting for your wallet…' : 'Sign and send with my wallet'}</button>
        </div>
      ) : (
        <p className="text-[var(--ink-3)]">To send it from here, connect the Freighter wallet that is this rule’s only signer.</p>
      )}
      <input className={field} value={payer} onChange={(e) => { setPayer(e.target.value); setBuilt('') }} placeholder="G-address that pays the fee" aria-label="G-address that pays the fee" />
      <button type="button" className={button} disabled={busy || !payer} onClick={() => void prepare()}>{busy ? 'Preparing…' : 'Prepare fix transaction'}</button>
      {built && (
        <>
          <textarea className={field} readOnly rows={5} value={built} aria-label="Unsigned transaction" />
          <button type="button" className="underline" onClick={() => void navigator.clipboard.writeText(built).then(() => setNote('Copied.'))}>Copy</button>
          <p>Unsigned, valid for one hour. Sign it with the tool your account uses, then simulate again before sending, so the fee covers checking the signatures.</p>
        </>
      )}
      {note && <p role="status">{note}</p>}
    </div>
  )
}

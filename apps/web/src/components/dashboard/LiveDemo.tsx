import '../../lib/polyfill'
import { useEffect, useRef, useState } from 'react'
import { auditDemoAccount, createVulnerableAccount, fixDemoAccount, type DemoAccount } from '@bulwark/core'
import { rpc } from '@stellar/stellar-sdk'
import RuleMap from './RuleMap'
import { connectFreighter } from '../../lib/freighter'

const server = new rpc.Server('https://soroban-testnet.stellar.org')
const button = 'rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50'

type Audit = Awaited<ReturnType<typeof auditDemoAccount>>

export default function LiveDemo() {
  const [account, setAccount] = useState<DemoAccount>()
  const [audit, setAudit] = useState<Audit>()
  const [fixTx, setFixTx] = useState('')
  const [step, setStep] = useState('')
  const [error, setError] = useState('')
  const [mine, setMine] = useState('')

  async function run(work: () => Promise<void>) {
    setError('')
    try {
      await work()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The demo stopped. Try again.')
    }
    setStep('')
  }

  const createForWallet = () => run(async () => {
    setMine('')
    setStep('Connecting your wallet')
    const wallet = await connectFreighter()
    const made = await createVulnerableAccount(server, setStep, wallet)
    setMine(made.id)
  })

  const create = () => run(async () => {
    setAccount(undefined)
    setAudit(undefined)
    setFixTx('')
    const made = await createVulnerableAccount(server, setStep)
    setStep('Auditing')
    setAudit(await auditDemoAccount(server, made))
    setAccount(made)
  })

  const fix = () => run(async () => {
    setStep('Signing and sending the fix')
    setFixTx(await fixDemoAccount(server, account!))
    setStep('Auditing again')
    setAudit(await auditDemoAccount(server, account!))
  })

  // Opening the panel starts the demo. The ref stops a second account being made if the effect runs twice.
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    void create()
  })

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] p-5 text-sm">
      <h2 className="text-base font-semibold">Live demo: find a bypass, then close it</h2>
      <p>Creates a new account on testnet with a throwaway key held only in this page. No wallet needed. It takes about a minute.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={button} disabled={!!step} onClick={() => void create()}>{account ? 'Start again' : 'Create a vulnerable account'}</button>
        {account && audit && !audit.protected && (
          <button type="button" className={button} disabled={!!step} onClick={() => void fix()}>Sign and send the fix</button>
        )}
        <button type="button" className="rounded-xl border border-[var(--pq)] px-5 py-3 text-sm font-semibold text-[var(--pq)] disabled:opacity-50" disabled={!!step} onClick={() => void createForWallet()}>
          Make a test account for my wallet
        </button>
      </div>
      {mine && <p>Your test account is ready. <a className="font-semibold underline" href={`/dashboard/auditor?id=${mine}`}>Audit it, then sign the fix with your wallet</a>.</p>}
      {step && <p role="status">{step}…</p>}
      {error && <p role="alert">{error}</p>}
      {account && audit && (
        <>
          <p role="status" className="text-base font-semibold" style={{ color: audit.protected ? 'var(--pq)' : '#C53030' }}>
            {audit.protected ? '✓ Protected: no bypass found' : `✕ Not protected: ${audit.findings.map((f) => `${f.id} ${f.severity}`).join(', ')}`}
          </p>
          <p className="break-all font-mono text-xs">{account.id}</p>
          {fixTx && <a className="underline" href={`https://stellar.expert/explorer/testnet/tx/${fixTx}`} target="_blank" rel="noreferrer">View the fix transaction</a>}
          <RuleMap rules={audit.rules} />
        </>
      )}
    </section>
  )
}

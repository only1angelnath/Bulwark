import '../../lib/polyfill'
import { Buffer } from 'buffer'
import { useEffect, useState, type ReactNode } from 'react'
import { createRecovery, depositToVault, executePlan, moveToPqOnly, openRecovery, parsePlanRequest, planMigration, pqOnlyChain, sendFromVault, signerId, toStroops, upgradeVault, cancelTighten, replaceChain, replaceKeys, type ExternalWallet, type MigrationPlan, type RecoveryKeys } from '@bulwark/core'
import { getAddress } from '@stellar/freighter-api'
import { useSearchParams } from 'react-router-dom'
import { card } from '../../components/dashboard/ContractLookup'
import ReplaceKeys from '../../components/dashboard/ReplaceKeys'
import Unlock from '../../components/dashboard/Unlock'
import { connectFreighter } from '../../lib/freighter'
import { chain, forgetFile, keepUnlocked, lock, rememberFile, server, show, unlockedKeys, useVault } from '../../lib/vault'

const button = 'rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50'
const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 text-sm'

// assets: [] sets the vault up without moving money. The owner chooses the amounts afterwards.
const request = (from: string, keys: RecoveryKeys) => parsePlanRequest({
  from,
  pqPublicKey: Buffer.from(keys.main.publicKey).toString('hex'),
  sparePqPublicKey: Buffer.from(keys.spare.publicKey).toString('hex'),
  assets: [],
})

function Step({ title, children }: { title: string; children: ReactNode }) {
  return <section className={`${card} space-y-3`}><h2 className="font-semibold">{title}</h2>{children}</section>
}

export default function Protect() {
  const [params] = useSearchParams()
  const wanted = params.get('account')
  const [wallet, setWallet] = useState<ExternalWallet | null>(null)
  const [keys, setKeys] = useState<RecoveryKeys | null>(null)
  const [plan, setPlan] = useState<MigrationPlan | null>(null)
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [dropWallet, setDropWallet] = useState(false)
  const [direction, setDirection] = useState<'in' | 'out'>('in')
  const [chosen, setChosen] = useState('XLM')
  const [amount, setAmount] = useState('')
  const [to, setTo] = useState('')
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const owner = wallet?.publicKey() ?? ''
  const { view, error: readError, reload } = useVault(owner)
  const hasKeys = (view?.status?.counts.pq ?? 0) > 0
  const old = view?.code === 'old'
  const setup = !!view && !view.protected && (view.code === 'none' || view.code === 'current')
  const out = old || direction === 'out'
  const holding = view?.holdings.find((h) => h.code + (h.issuer ?? '') === chosen) ?? view?.holdings[0]
  const max = holding ? (out ? holding.vault : holding.spendable) : 0n
  let value = 0n
  try { value = toStroops(amount) } catch { /* not a valid amount yet */ }

  // Two issuers can use the same asset code, so show which is which.
  const label = (h: { code: string; issuer?: string }) =>
    h.issuer && view!.holdings.filter((o) => o.code === h.code).length > 1 ? `${h.code} (${h.issuer.slice(0, 4)}…${h.issuer.slice(-4)})` : h.code

  const add = (line: string) => setLog((lines) => [...lines, line])
  async function act(work: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await work() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') }
    setBusy(false)
  }

  async function connectNow() {
    const connected = await connectFreighter()
    if (wanted && wanted !== connected.publicKey()) {
      throw new Error(`You scanned ${wanted.slice(0, 4)}…${wanted.slice(-4)}. Switch your wallet to that account, then connect again.`)
    }
    setWallet(connected)
    setKeys(unlockedKeys(connected.publicKey()))
  }

  // Connect by itself if this site was already allowed in the wallet.
  useEffect(() => {
    if (localStorage.getItem('bulwark-signed-out')) return
    getAddress().then((reply) => (reply.address ? connectNow() : undefined)).catch((e) => setError(e instanceof Error ? e.message : 'Could not connect.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function fresh() {
    const current = unlockedKeys(owner)
    if (!current) {
      setKeys(null)
      throw new Error('Locked after 15 minutes. Unlock again.')
    }
    return { wallet: wallet!, ...current }
  }

  const open = (file: string, passphrase: string, remember: boolean) => act(async () => {
    const opened = await openRecovery(file, passphrase, owner)
    const id = signerId(2, Buffer.from(opened.main.publicKey))
    if (hasKeys && !view?.status?.signers.some((s) => s.id === id)) throw new Error('This file does not belong to this vault.')
    if (setup) setPlan(await planMigration(chain, request(owner, opened)))
    if (remember) rememberFile(owner, file)
    keepUnlocked(owner, opened)
    setKeys(opened)
  })

  // Unlocked earlier in this visit: the setup list still needs loading.
  const check = () => act(async () => setPlan(await planMigration(chain, request(owner, fresh()))))

  const download = () => act(async () => {
    if (pass !== again) throw new Error('The two passphrases are not the same.')
    const file = await createRecovery(owner, pass)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([file], { type: 'application/json' }))
    link.download = `bulwark-recovery-${owner.slice(0, 6)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setPass('')
    setAgain('')
    add('Recovery file downloaded. Now unlock it below to prove it works.')
  })

  const protect = () => act(async () => {
    const signers = fresh()
    const result = await executePlan(server, chain, request(owner, signers), signers, { log: add })
    setPlan(result.plan)
    add('Your vault is ready. Now choose how much to move in.')
    reload()
  })

  const move = () => act(async () => {
    const asset = holding!.issuer ? { code: holding!.code, issuer: holding!.issuer } : undefined
    const { hash } = out
      ? await sendFromVault(server, { vault: view!.id, to: to.trim() || owner, amount, asset }, fresh())
      : await depositToVault(server, { vault: view!.id, amount, asset }, wallet!)
    add(`${out ? 'Taken out' : 'Moved in'}: ${amount} ${holding!.code}. Transaction ${hash}`)
    setAmount('')
    reload()
  })

  const update = () => act(async () => {
    await upgradeVault(server, view!.id, fresh())
    add('Your vault now runs the fixed code.')
    reload()
  })

  const pqOnly = () => act(async () => {
    try {
      await moveToPqOnly(pqOnlyChain(server, view!.id, fresh(), () => chain.vaultStatus(view!.id)), add)
    } finally {
      reload()
    }
  })

  const cancel = () => act(async () => {
    await cancelTighten(server, view!.id, fresh())
    add('The pending change was cancelled.')
    reload()
  })

  const replace = async (next: RecoveryKeys, remember: string) => {
    const signers = fresh()
    await replaceKeys(replaceChain(server, view!.id, signers.wallet, () => chain.vaultStatus(view!.id)), next, signers.main, add)
    forgetFile(owner)
    if (remember) rememberFile(owner, remember)
    keepUnlocked(owner, next)
    setKeys(next)
    reload()
  }

  const todo = plan?.steps.filter((s) => !s.done) ?? []

  return (
    <div className="space-y-5 text-[var(--ink)]">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Protect my account</h1>
        <p className="mt-2 text-sm text-[var(--ink-2)]">Keep as much as you like in a vault that needs your wallet and a post-quantum key. Testnet only. Not independently audited.</p>
      </header>

      {!wallet && (
        <Step title="Connect your wallet">
          <p className="text-sm">You need the wallet extension, set to Testnet.</p>
          <button type="button" className={button} disabled={busy} onClick={() => void act(connectNow)}>Connect Freighter</button>
        </Step>
      )}
      {wallet && !view && !readError && <p className="text-sm">Reading your account…</p>}
      {readError && <p role="alert" className="text-sm text-red-500">{readError} <button type="button" className="underline" onClick={reload}>Refresh</button></p>}
      {view?.code === 'foreign' && <p role="alert" className="text-sm text-red-500">The contract at your vault address is not Bulwark code. Do not send money to it.</p>}

      {view && view.code !== 'none' && view.code !== 'foreign' && (
        <Step title="Your money">
          <table className="w-full text-left text-sm">
            <thead><tr className="text-[var(--ink-3)]"><th className="py-1">Asset</th><th>In wallet</th><th>In vault</th></tr></thead>
            <tbody>{view.holdings.map((h) => <tr key={h.code + h.issuer}><td className="py-1 font-semibold">{label(h)}</td><td>{show(h.wallet)}</td><td>{show(h.vault)}</td></tr>)}</tbody>
          </table>
          <p className="break-all font-mono text-xs text-[var(--ink-3)]">Vault {view.id}</p>
        </Step>
      )}

      {setup && !hasKeys && !keys && (
        <Step title="1. Create your recovery file">
          <p className="text-sm text-[var(--ink-2)]">It holds your post-quantum keys. Lose the file or forget the passphrase and the money in the vault is gone. Already have one? Skip to unlocking.</p>
          <p className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm"><strong>Keep this file safe.</strong> You need it and your passphrase to get money out of your vault. Save a second copy somewhere private, never share it, and remember that nobody can recover it for you.</p>
          <input type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Choose a passphrase (12 characters or more)" autoComplete="new-password" />
          <input type="password" className={field} value={again} onChange={(e) => setAgain(e.target.value)} placeholder="Repeat the passphrase" autoComplete="new-password" />
          <button type="button" className={button} disabled={busy || pass.length < 12} onClick={download}>Create and download my file</button>
        </Step>
      )}

      {wallet && view && view.code !== 'foreign' && !keys && (setup || old) && (
        <Step title={setup ? '2. Unlock your recovery file' : 'Unlock to update your vault'}>
          <Unlock key={owner} owner={owner} busy={busy} onOpen={open} />
        </Step>
      )}

      {setup && keys && (
        <Step title="3. Set up your vault">
          {!plan && <button type="button" className={button} disabled={busy} onClick={check}>Show what will happen</button>}
          {plan?.blockers.map((b) => <p key={b} className="text-sm text-red-500">{b}</p>)}
          {plan && (
            <>
              <ol className="list-decimal space-y-1 pl-5 text-sm">{todo.map((s) => <li key={s.title}>{s.title}</li>)}</ol>
              <p className="text-sm text-[var(--ink-2)]">No money moves yet. Your wallet will ask you to approve several times. If it stops, press the button again.</p>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />I saved my recovery file and passphrase. I know some steps cannot be undone.</label>
              <button type="button" className={button} disabled={busy || !understood || plan.blockers.length > 0} onClick={protect}>{busy ? 'Working…' : 'Set up my vault'}</button>
            </>
          )}
        </Step>
      )}

      {keys && old && (
        <Step title="Update your vault (security fix)">
          <p className="text-sm">Your vault runs older code, where the recovery file alone could move money. Updating keeps your money where it is.</p>
          <button type="button" className={button} disabled={busy} onClick={update}>{busy ? 'Working…' : 'Update my vault'}</button>
        </Step>
      )}

      {view?.protected && view.status?.pending && (
        <Step title="A change is waiting on your vault">
          <p className="text-sm">A switch to {view.status.pending.target} was started and not finished. Cancel it if you did not mean to.</p>
          {keys
            ? <button type="button" className={button} disabled={busy} onClick={cancel}>{busy ? 'Working…' : 'Cancel the change'}</button>
            : <p className="text-sm text-[var(--ink-3)]">To cancel it, choose Take out below and unlock first.</p>}
        </Step>
      )}

      {view && holding && (view.protected || (old && keys)) && (
        <Step title={out ? 'Take money out of the vault' : 'Move money into the vault'}>
          {!old && (
            <div className="flex gap-2">
              {(['in', 'out'] as const).map((d) => (
                <button key={d} type="button" aria-pressed={direction === d} onClick={() => { setDirection(d); setAmount('') }} className={`rounded-xl px-4 py-2 text-sm font-semibold ${direction === d ? 'bg-[var(--pq)] text-white' : 'bg-[var(--surface-2)]'}`}>{d === 'in' ? 'Move in' : 'Take out'}</button>
              ))}
            </div>
          )}
          {out && !keys && (
            <>
              <p className="text-sm">Unlock once with your recovery file to take money out.</p>
              <Unlock key={owner} owner={owner} busy={busy} onOpen={open} />
            </>
          )}
          {(!out || keys) && (<>
          <select className={field} value={chosen} onChange={(e) => { setChosen(e.target.value); setAmount('') }}>
            {view.holdings.map((h) => <option key={h.code + h.issuer} value={h.code + (h.issuer ?? '')}>{label(h)}</option>)}
          </select>
          <div className="flex gap-2">
            <input className={field} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" inputMode="decimal" />
            <button type="button" className="rounded-xl bg-[var(--surface-2)] px-4 text-sm font-semibold" onClick={() => setAmount(show(max))}>Max</button>
          </div>
          <p className="text-xs text-[var(--ink-3)]">Available: {show(max)} {holding.code}{value > max && <span className="text-red-500"> (that is more than you have)</span>}</p>
          {out && <input className={field} value={to} onChange={(e) => setTo(e.target.value)} placeholder="Send to: leave empty for your own wallet" />}
          {!out && <p className="text-xs text-[var(--ink-3)]">Only move money in if you still have your recovery file and passphrase: you need both to take it out.</p>}
          <button type="button" className={button} disabled={busy || value <= 0n || value > max} onClick={move}>{busy ? 'Working…' : out ? 'Take out' : 'Move in'}</button>
          </>)}
        </Step>
      )}

      {keys && view?.protected && (
        <ReplaceKeys key={keys.main.publicKey.join()} owner={owner} busy={busy} current={keys} unfinished={(view.status?.counts.pq ?? 0) > 2} act={act} onReplace={replace} />
      )}

      {keys && view?.protected && view.status?.phase === 'Strict' && (
        <details className={card}>
          <summary className="cursor-pointer font-semibold">Advanced: switch to PqOnly (optional, most people should not)</summary>
          <div className="mt-3 space-y-3 text-sm">
            <p>In PqOnly the post-quantum key alone is enough, so <strong>anyone who gets your recovery file and passphrase can take the money</strong>. It cannot be undone.</p>
            <label className="flex gap-2"><input type="checkbox" checked={dropWallet} onChange={(e) => setDropWallet(e.target.checked)} />I understand my wallet will no longer protect this vault.</label>
            <button type="button" className={button} disabled={busy || !dropWallet} onClick={pqOnly}>{busy ? 'Working…' : 'Switch to PqOnly'}</button>
          </div>
        </details>
      )}

      {keys && <button type="button" className="text-sm underline" onClick={() => { lock(); setKeys(null); setPlan(null) }}>Lock my keys now</button>}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      {log.length > 0 && <ul className={`${card} space-y-1 break-all font-mono text-xs`}>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </div>
  )
}

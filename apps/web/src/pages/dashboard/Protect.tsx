import '../../lib/polyfill'
import { Buffer } from 'buffer'
import { useState, type ReactNode } from 'react'
import { createRecovery, executePlan, openRecovery, parsePlanRequest, planMigration, sendFromVault, testnetPlanChain, vaultAddress, GUARD_VAULT_WASM_HASH, OLD_VAULT_WASM_HASHES, moveToPqOnly, pqOnlyChain, upgradeVault, type VaultStatus, type ExternalWallet, type MigrationPlan, type RecoveryKeys } from '@bulwark/core'
import { rpc } from '@stellar/stellar-sdk'
import { useSearchParams } from 'react-router-dom'
import { card } from '../../components/dashboard/ContractLookup'
import { connectFreighter } from '../../lib/freighter'

const HORIZON = 'https://horizon-testnet.stellar.org'
const server = new rpc.Server('https://soroban-testnet.stellar.org')
const chain = testnetPlanChain(server, HORIZON)
const button = 'rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50'
const field = 'w-full rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface-2)] px-4 py-3 text-sm'
type Asset = { code: string; issuer: string }

const request = (wallet: ExternalWallet, keys: RecoveryKeys) => parsePlanRequest({
  from: wallet.publicKey(),
  pqPublicKey: Buffer.from(keys.main.publicKey).toString('hex'),
  sparePqPublicKey: Buffer.from(keys.spare.publicKey).toString('hex'),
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
  const [assets, setAssets] = useState<Asset[]>([])
  const [pass, setPass] = useState('')
  const [saved, setSaved] = useState(false)
  const [understood, setUnderstood] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [send, setSend] = useState({ to: '', amount: '', asset: '' })

  const [code, setCode] = useState<string | null>(null)
  const [status, setStatus] = useState<VaultStatus | null>(null)
  const [dropWallet, setDropWallet] = useState(false)

  async function readVault(owner: string) {
    const id = vaultAddress(owner)
    const hash = await chain.wasmHash(id)
    const current = hash ? await chain.vaultStatus(id) : null
    setCode(hash)
    setStatus(current)
    return current
  }
  const old = !!code && OLD_VAULT_WASM_HASHES.includes(code)
  const foreign = !!code && !old && code !== GUARD_VAULT_WASM_HASH
  const hasKeys = !!status && status.counts.pq > 0

  const add = (line: string) => setLog((lines) => [...lines, line])
  async function act(work: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await work() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') }
    setBusy(false)
  }

  const connect = () => act(async () => {
    const connected = await connectFreighter()
    if (wanted && wanted !== connected.publicKey()) {
      throw new Error(`You scanned ${wanted.slice(0, 4)}…${wanted.slice(-4)}. Switch your wallet to that account, then connect again.`)
    }
    const account = await (await fetch(`${HORIZON}/accounts/${connected.publicKey()}`)).json()
    setAssets((account.balances ?? []).filter((b: { asset_code?: string }) => b.asset_code).map((b: { asset_code: string; asset_issuer: string }) => ({ code: b.asset_code, issuer: b.asset_issuer })))
    setSend((s) => ({ ...s, to: connected.publicKey() }))
    if ((await readVault(connected.publicKey()))?.counts.pq) setSaved(true)
    setWallet(connected)
  })

  const refresh = async () => {
    await readVault(wallet!.publicKey())
    setPlan(await planMigration(chain, request(wallet!, keys!)))
  }

  const update = () => act(async () => {
    await upgradeVault(server, vaultAddress(wallet!.publicKey()), { wallet: wallet!, ...keys! })
    add('Your vault now runs the fixed code.')
    await refresh()
  })

  const pqOnly = () => act(async () => {
    const id = vaultAddress(wallet!.publicKey())
    await moveToPqOnly(pqOnlyChain(server, id, { wallet: wallet!, ...keys! }, () => chain.vaultStatus(id)), add)
    await refresh()
  })

  const download = () => act(async () => {
    const file = await createRecovery(wallet!.publicKey(), pass)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([file], { type: 'application/json' }))
    link.download = `bulwark-recovery-${wallet!.publicKey().slice(0, 6)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setPass('')
    setSaved(true)
  })

  const open = (file: File) => act(async () => {
    const opened = await openRecovery(await file.text(), pass, wallet!.publicKey())
    setPass('')
    setKeys(opened)
    setPlan(await planMigration(chain, request(wallet!, opened)))
  })

  const run = () => act(async () => {
    const result = await executePlan(server, chain, request(wallet!, keys!), { wallet: wallet!, ...keys! }, { log: add })
    setPlan(result.plan)
    add('Done. Your funds are in your vault.')
    await readVault(wallet!.publicKey())
  })

  const transfer = () => act(async () => {
    const asset = assets.find((a) => `${a.code}:${a.issuer}` === send.asset)
    const { hash } = await sendFromVault(server, { vault: vaultAddress(wallet!.publicKey()), to: send.to.trim(), amount: send.amount, asset }, { wallet: wallet!, ...keys! })
    add(`Sent. Transaction ${hash}`)
  })

  const pending = plan?.steps.filter((s) => !s.done) ?? []

  return (
    <div className="space-y-5 text-[var(--ink)]">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Protect my account</h1>
        <p className="mt-2 text-sm text-[var(--ink-2)]">Move your Testnet funds into a vault that needs your wallet and a post-quantum key. Testnet only. Not independently audited.</p>
      </header>

      <Step title="1. Connect your wallet">
        {wallet ? <p className="break-all font-mono text-xs">{wallet.publicKey()}</p>
          : <button type="button" className={button} disabled={busy} onClick={connect}>Connect Freighter</button>}
      </Step>

      {wallet && !keys && !saved && (
        <Step title="2. Create your recovery file">
          <p className="text-sm text-[var(--ink-2)]">It holds your post-quantum keys, locked with a passphrase you choose. Lose the file or forget the passphrase and the money in the vault is gone. Nobody can reset it.</p>
          <input type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Choose a passphrase (12 characters or more)" autoComplete="new-password" />
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className={button} disabled={busy || pass.length < 12} onClick={download}>Create and download my file</button>
            <button type="button" className="text-sm underline" onClick={() => { setPass(''); setSaved(true) }}>I already have a file</button>
          </div>
        </Step>
      )}

      {wallet && !keys && saved && (
        <Step title="3. Open your file to check it works">
          <p className="text-sm text-[var(--ink-2)]">Your file is in your Downloads folder, named bulwark-recovery-…json. Type your passphrase, then press the button and pick that file.</p>
          <input type="password" className={field} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Type your passphrase again" autoComplete="current-password" />
          <label className={`${button} inline-block ${busy || pass.length < 12 ? 'opacity-50' : 'cursor-pointer'}`}>
            {busy ? 'Opening…' : 'Choose my recovery file'}
            <input type="file" accept=".json,application/json" className="sr-only" disabled={busy || pass.length < 12} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f) }} />
          </label>
          {!hasKeys && <button type="button" className="block text-sm underline" onClick={() => { setPass(''); setSaved(false) }}>Back</button>}
          {hasKeys && <p className="text-sm text-[var(--ink-2)]">This account already has a vault, so use the file you made for it. A new file would not work.</p>}
        </Step>
      )}

      {keys && old && (
        <Step title="Update your vault (security fix)">
          <p className="text-sm">Your vault runs older code, where the recovery file alone could move funds. Updating needs your approval and keeps your money where it is.</p>
          <button type="button" className={button} disabled={busy} onClick={update}>{busy ? 'Working…' : 'Update my vault'}</button>
        </Step>
      )}
      {keys && foreign && <p role="alert" className="text-sm text-red-500">The contract at your vault address is not Bulwark code. Do not send funds to it.</p>}

      {plan && pending.length > 0 && (
        <Step title="4. Check what will happen">
          {plan.blockers.map((b) => <p key={b} className="text-sm text-red-500">{b}</p>)}
          <ol className="list-decimal space-y-1 pl-5 text-sm">{pending.map((s) => <li key={s.title}>{s.title}</li>)}</ol>
          <p className="text-sm text-[var(--ink-2)]">Freighter will ask you to approve several times. Keep this page open. If it stops, press the button again.</p>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />I saved my recovery file and passphrase. I know some steps cannot be undone.</label>
          <button type="button" className={button} disabled={busy || !understood || plan.blockers.length > 0} onClick={run}>{busy ? 'Working…' : 'Protect my account'}</button>
        </Step>
      )}

      {keys && plan && !foreign && pending.length === 0 && (
        <Step title="Send from your vault">
          <p className="break-all font-mono text-xs">{vaultAddress(wallet!.publicKey())}</p>
          <select className={field} value={send.asset} onChange={(e) => setSend({ ...send, asset: e.target.value })}>
            <option value="">XLM</option>
            {assets.map((a) => <option key={`${a.code}:${a.issuer}`} value={`${a.code}:${a.issuer}`}>{a.code}</option>)}
          </select>
          <input className={field} value={send.amount} onChange={(e) => setSend({ ...send, amount: e.target.value })} placeholder="Amount" inputMode="decimal" />
          <input className={field} value={send.to} onChange={(e) => setSend({ ...send, to: e.target.value })} placeholder="Send to (G-address). Starts as your own wallet" />
          <button type="button" className={button} disabled={busy || !send.amount || !send.to} onClick={transfer}>{busy ? 'Working…' : 'Send'}</button>
        </Step>
      )}

      {keys && status?.phase === 'Strict' && code === GUARD_VAULT_WASM_HASH && (
        <details className={card}>
          <summary className="cursor-pointer font-semibold">Advanced: switch to PqOnly (optional, most people should not)</summary>
          <div className="mt-3 space-y-3 text-sm">
            <p>Today a payment needs your wallet and your post-quantum key. In PqOnly the post-quantum key alone is enough, so <strong>anyone who gets your recovery file and passphrase can take the money</strong>. It helps only if you expect to lose your wallet. It cannot be undone.</p>
            <label className="flex gap-2"><input type="checkbox" checked={dropWallet} onChange={(e) => setDropWallet(e.target.checked)} />I understand my wallet will no longer protect this vault.</label>
            <button type="button" className={button} disabled={busy || !dropWallet} onClick={pqOnly}>{busy ? 'Working…' : 'Switch to PqOnly'}</button>
          </div>
        </details>
      )}

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      {log.length > 0 && <ul className={`${card} space-y-1 break-all font-mono text-xs`}>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </div>
  )
}

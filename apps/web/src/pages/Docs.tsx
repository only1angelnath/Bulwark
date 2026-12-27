import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, BookOpen, Info, TriangleAlert } from 'lucide-react'

const card = 'rounded-2xl border border-[var(--ink-3)]/20 bg-[var(--surface)]'

function S({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="scroll-mt-28 space-y-5 border-b border-[var(--ink-3)]/20 py-10 text-[15px] leading-7 first:pt-0 last:border-0"><h2 className="text-3xl font-semibold tracking-tight">{title}</h2>{children}</section>
}
const H = ({ children }: { children: string }) => <h3 className="pt-2 text-lg font-semibold">{children}</h3>
function Note({ warn, children }: { warn?: boolean; children: ReactNode }) {
  const Icon = warn ? TriangleAlert : Info
  return <div className={`flex gap-3 rounded-2xl border p-4 text-sm ${warn ? 'border-amber-500/40 bg-amber-500/10' : 'border-[var(--pq)]/30 bg-[var(--pq)]/10'}`}><Icon size={18} className={`mt-1 shrink-0 ${warn ? 'text-amber-500' : 'text-[var(--pq)]'}`} /><p>{children}</p></div>
}
function T({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className={`${card} overflow-x-auto`}>
      <table className="w-full text-left text-sm">
        <thead className="bg-[var(--surface-2)]"><tr>{head.map((h) => <th key={h} className="px-5 py-3 text-xs uppercase tracking-wider text-[var(--ink-3)]">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.join()} className="border-t border-[var(--ink-3)]/15">{r.map((c, i) => <td key={i} className={`px-5 py-3 align-top ${i === 0 ? 'font-semibold' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
function Flow({ steps }: { steps: [string, string][] }) {
  return (
    <ol className="flex flex-col items-stretch gap-2 lg:flex-row">
      {steps.map(([name, note], i) => (
        <li key={name} className="flex flex-1 flex-col items-center gap-2 lg:flex-row">
          <div className="w-full flex-1 self-stretch rounded-xl border border-[var(--pq)] p-3 text-center text-sm"><strong className="block">{name}</strong><span className="text-[var(--ink-3)]">{note}</span></div>
          {i < steps.length - 1 && <span aria-hidden className="text-[var(--pq)] max-lg:rotate-90">→</span>}
        </li>
      ))}
    </ol>
  )
}
function Box({ name, note }: { name: string; note: string }) {
  return <div className="rounded-xl border border-[var(--pq)] p-3 text-center text-sm"><strong className="block">{name}</strong><span className="text-[var(--ink-3)]">{note}</span></div>
}
const Down = ({ label }: { label: string }) => <p className="text-center text-xs text-[var(--ink-3)]">↓ {label}</p>
const Code = ({ children }: { children: string }) => <pre className="overflow-x-auto rounded-2xl bg-[#17151f] p-5 text-[13px] leading-6 text-[#e8e6f5]">{children}</pre>

const groups = [
  ['Start here', [['introduction', 'Introduction'], ['quickstart', 'Quickstart'], ['concepts', 'Core concepts']]],
  ['Guides', [['migration', 'Migration'], ['auditor', 'Bypass Auditor'], ['scanner', 'Readiness Scanner'], ['keys', 'Keys and recovery']]],
  ['Reference', [['architecture', 'Architecture'], ['contract', 'Guard Vault contract'], ['auth', 'Authorization'], ['api', 'HTTP API'], ['cli', 'CLI and local setup'], ['limits', 'Security and limits']]],
] as const
const ids = groups.flatMap(([, items]) => items.map(([id]) => id))

export default function Docs() {
  const [active, setActive] = useState('introduction')
  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
    const spy = () => setActive(ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? 1e9) <= 160).at(-1) ?? 'introduction')
    window.addEventListener('scroll', spy, { passive: true })
    return () => window.removeEventListener('scroll', spy)
  }, [])

  const menu = groups.map(([group, items]) => (
    <div key={group} className="mb-6">
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--ink-3)]">{group}</p>
      {items.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} className={`block rounded-xl px-3 py-2 text-sm ${active === id ? 'bg-[var(--pq)]/10 font-semibold text-[var(--pq)]' : 'text-[var(--ink-3)] hover:text-[var(--ink)]'}`}>{label}</a>)}
    </div>
  ))

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)]">
      <header className="sticky top-0 z-20 border-b border-[var(--ink-3)]/20 bg-[var(--surface-2)]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 text-lg font-semibold"><img src="/brand/bulwark-mark.svg" alt="" className="h-10 w-10" />Bulwark</Link>
            <span className="hidden items-center gap-2 rounded-full border border-[var(--ink-3)]/25 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--pq)] sm:flex"><BookOpen size={14} />Documentation</span>
          </div>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link to="/" className="flex items-center gap-2"><ArrowLeft size={16} />Home</Link>
            <Link to="/dashboard" className="flex items-center gap-2 rounded-full bg-[var(--pq)] px-5 py-3 text-white">Open dashboard<ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl gap-12 px-4 py-8">
        <aside className="sticky top-28 hidden max-h-[calc(100vh-8rem)] w-56 shrink-0 self-start overflow-y-auto lg:block"><nav aria-label="Documentation">{menu}</nav></aside>
        <main className="min-w-0 max-w-3xl flex-1">
          <details className={`${card} mb-6 p-3 lg:hidden`}><summary className="cursor-pointer text-sm font-semibold">Contents</summary><div className="mt-3">{menu}</div></details>
        <S id="introduction" title="Introduction">
          <p>Bulwark checks whether a post-quantum key really protects a Stellar account, and provides a vault that requires one. It runs on Stellar testnet.</p>
          <H>What you get</H>
          <ul className="list-disc space-y-1 pl-5"><li>An explained risk score for a classic account.</li><li>An audit of a smart account for ways around its ML-DSA key.</li><li>A Guard Vault that tightens in steps, each behind a timelock.</li><li>A web app, a CLI and an HTTP API over one shared library.</li></ul>
          <Note>Everything runs on Stellar testnet. Testnet tokens have no real value, and there is no mainnet support.</Note>
          <H>Why it matters</H>
          <p>Stellar Protocol 30 lets contracts verify ML-DSA signatures. Adding an ML-DSA signer is not the same as requiring it. If any other path authorizes an action with only a classical key, an attacker who can forge that key uses that path.</p>
          <Flow steps={[['Scan', 'What can one classical key do?'], ['Audit', 'Is there a way around the PQ key?'], ['Prove', 'Can the PQ key really sign?'], ['Enforce', 'Require it, after a delay']]} />
        </S>
        <S id="quickstart" title="Quickstart">
          <H>In the browser</H>
          <ol className="list-decimal space-y-1 pl-5"><li>Install the Freighter extension and set it to Testnet.</li><li>Open the dashboard and connect your wallet.</li><li>Run the Readiness Scanner on your address.</li><li>In the Bypass Auditor, press Use example to see an audit.</li><li>Open Protect account to set up a vault. Keep the recovery file and passphrase.</li></ol>
          <H>From a terminal</H>
          <Code>{`curl -s https://bulwark-pq.vercel.app/api/health
curl -s https://bulwark-pq.vercel.app/api/audit/CBYW572RD2FKDPBV5I24IT25X4JOS6TDLRUN5NCYVCYQFFZ4XMXLCH6W`}</Code>
          <Note warn>Use test funds only. Bulwark is not independently audited.</Note>
        </S>
        <S id="concepts" title="Core concepts">
          <T head={['Term', 'Meaning']} rows={[
            ['ML-DSA', 'The NIST post-quantum signature scheme (FIPS 204) that Stellar contracts can verify.'],
            ['Classic account', 'A G address, controlled by Ed25519 keys.'],
            ['Smart account', 'A C address whose contract code decides what is authorized.'],
            ['Bypass', 'A way to authorize an action without the ML-DSA signature.'],
            ['Guard Vault', 'Bulwark’s smart account for holding funds.'],
            ['Canary', 'A harmless on-chain call signed by the ML-DSA key alone, proving it works.'],
            ['Timelock', 'The wait between starting and finishing a stricter phase.'],
            ['Phase', 'Which signatures the vault currently requires.'],
          ]} />
          <Note>Adding a key is not the same as requiring it. Only the rule that is enforced protects the account.</Note>
        </S>
        <S id="migration" title="Migration from a classic account">
          <p>The planner reads chain state, works out which steps are done and builds the next unsigned one, so an interrupted migration can be resumed.</p>
          <T head={['#', 'Step', 'Signed by']} rows={[
            ['1', 'Deploy the vault with your Ed25519 key as first signer', 'Wallet'],
            ['2', 'Add the ML-DSA key and a spare', 'Wallet'],
            ['3', 'Record a canary', 'ML-DSA key'],
            ['4', 'Begin Hybrid, wait for the timelock, finalize', 'Wallet'],
            ['5', 'Begin Strict, wait, finalize', 'Wallet and ML-DSA'],
            ['6', 'Move funds in', 'Wallet'],
          ]} />
          <p className="text-sm">The order above is the security order; the web app may let you move funds at another point. Funds are protected once the vault is Strict. The planner’s default timelock is 20 ledgers, a short testnet value.</p>
        </S>
        <S id="auditor" title="Bypass Auditor">
          <p>Reads every context rule of an OpenZeppelin smart account and asks of each: can it be satisfied without an ML-DSA signature?</p>
          <Flow steps={[['Read', 'rules, signers, policies, expiry'], ['Classify', 'PQ, classical or unknown'], ['Evaluate', 'can PQ be skipped?'], ['Report', 'findings and verdict']]} />
          <T head={['Rule', 'Severity', 'Finds']} rows={[
            ['BYP-001', 'Critical', 'A rule that needs no ML-DSA signer'], ['BYP-002', 'High', 'A threshold reachable without the ML-DSA signer'],
            ['BYP-003', 'Critical', 'No lasting administrative rule with ML-DSA'], ['BYP-004', 'Moderate', 'The ML-DSA rule expires'],
            ['BYP-005', 'High', 'An ML-DSA verifier that is not recognised'],
          ]} />
          <p className="text-sm">Policies it cannot analyse are treated as bypassable, and an account with unreadable rules is never reported as protected. For BYP-001 and BYP-002 it can prepare an unsigned remove_context_rule transaction, only when a lasting ML-DSA rule for any action remains.</p>
        </S>
        <S id="scanner" title="Readiness Scanner">
          <p>Scores a classic account from 0 to 100, higher meaning more risk. Every point comes from a named factor with its evidence.</p>
          <T head={['Factor', 'Points']} rows={[['single-ed25519-signer', '35'], ['weak-multisig', '20'], ['no-migration-path', '10'], ['clawback-asset-held', '5'], ['auth-required-asset-held', '5']]} />
          <T head={['0-19', '20-39', '40-59', '60-79', '80-100']} rows={[['Info or low', 'Low', 'Moderate', 'High', 'Critical']]} />
          <p className="text-sm">The band shown can reflect the most serious finding. The score ignores the value held.</p>
        </S>
        <S id="keys" title="Keys and recovery">
          <Flow steps={[['Two ML-DSA seeds', 'made on your device'], ['PBKDF2-SHA256', '600,000 iterations'], ['AES-256-GCM', 'bound to your wallet address'], ['Recovery file', 'you keep it']]} />
          <p className="text-sm">Bulwark has no copy of the file or passphrase and cannot recover them. Keep both: a Strict vault needs the wallet and an ML-DSA key.</p>
        </S>
        <S id="architecture" title="Architecture">
          <div className="space-y-2">
            <div className="grid gap-2 sm:grid-cols-2"><Box name="Web app (React, Vite)" note="Wallet connect, ML-DSA keys and signing in the browser" /><Box name="CLI" note="Same flows from a terminal" /></div>
            <Down label="typed calls; the web app also uses HTTP for reads" />
            <div className="grid gap-2 sm:grid-cols-2"><Box name="HTTP API (Hono)" note="Reads chain state. Never signs, never receives seeds" /><Box name="@bulwark/core" note="Scanner, auditor, planner, signing, recovery file" /></div>
            <Down label="Soroban RPC and Horizon" />
            <div className="grid gap-2 sm:grid-cols-3"><Box name="Classic account" note="Ed25519 key in your wallet" /><Box name="Guard Vault" note="Contract account that holds funds" /><Box name="OpenZeppelin account" note="Audited through its public views" /></div>
          </div>
          <p className="text-sm">Lockout checks live in the contract. Off-chain code only advises and builds transactions.</p>
          <T head={['Path', 'Contents']} rows={[['contracts/guard-vault', 'Soroban contract in Rust'], ['packages/core', 'Shared TypeScript logic and types'], ['packages/api', 'HTTP API'], ['packages/cli', 'bulwark command'], ['apps/web', 'This web app']]} />
        </S>
        <S id="contract" title="Guard Vault contract">
          <p>The vault is a custom account: the network calls its <code>__check_auth</code> to decide whether an action is authorized. Its phase only moves forward.</p>
          <Flow steps={[['Legacy', 'wallet key only'], ['PqAdded', 'add_signer'], ['CanaryOk', 'record_canary'], ['Hybrid', 'begin, wait, finalize'], ['Strict', 'begin, wait, finalize']]} />
          <p className="text-sm">The contract also defines a final PqOnly phase. It needs two ML-DSA signers and the web app no longer offers it.</p>
          <T head={['Function', 'What it does', 'Guard']} rows={[
            ['add_signer', 'Registers an Ed25519 or ML-DSA-44/65/87 key', 'Checks key length and duplicates'],
            ['remove_signer', 'Removes a key, and its canary if it made one', 'Refused if the phase could no longer be satisfied'],
            ['record_canary', 'An ML-DSA key signs a harmless write', 'Cannot share an authorization with other calls'],
            ['begin_tighten', 'Schedules a stricter phase', 'Needs a canary; one pending change at a time'],
            ['finalize_tighten', 'Applies it', 'Refused until the timelock ends'],
            ['cancel_tighten', 'Drops a pending change', 'Admin authorization'],
            ['upgrade', 'Replaces the contract code', 'Admin authorization'],
          ]} />
          <p className="text-sm">Views: phase, counts, pending, canary, config, signer_ids, signer. A signer id is SHA-256 of an algorithm tag byte followed by the public key. Events carry the id, never the full key.</p>
        </S>
        <S id="auth" title="Authorization">
          <p>Each call is classified, the strictest requirement across the whole authorization entry is taken, and those signatures are verified over the same payload.</p>
          <Flow steps={[['Classify', 'canary, admin or routine'], ['Look up', 'phase × class'], ['Take strictest', 'across all calls'], ['Verify', 'Ed25519 and/or ML-DSA']]} />
          <T head={['Phase', 'Routine (transfers)', 'Admin (signers, phase, code)', 'Canary']} rows={[
            ['Legacy, PqAdded, CanaryOk', 'Ed25519', 'Ed25519', 'ML-DSA'],
            ['Hybrid', 'Ed25519', 'Both', 'ML-DSA'],
            ['Strict', 'Both', 'Both', 'ML-DSA'],
            ['PqOnly', 'ML-DSA', 'ML-DSA', 'ML-DSA'],
          ]} />
          <p className="text-sm">A proof has a classical list and a PQ list; a required list must hold exactly one signature. ML-DSA verification uses a context string fixed when the vault is created.</p>
        </S>
        <S id="api" title="HTTP API">
          <T head={['Route', 'Returns']} rows={[['GET /api/health', 'Liveness'], ['GET /api/scan/:G', 'Risk score and findings'], ['GET /api/audit/:C', 'Rules, findings, verdict'], ['GET /api/vault/:C/status', 'Phase, signers, canary, pending change'], ['POST /api/migrate/plan', 'Steps and the next unsigned transaction']]} />
          <p className="text-sm">Errors have the shape below. Requests are rate limited.</p>
          <Code>{'{ "error": { "code": "BAD_ADDRESS", "message": "Expected a Stellar address starting with G." } }'}</Code>
        </S>
        <S id="cli" title="CLI and local setup">
          <p className="text-sm">Needs Node 22.12 or newer; the contract also needs Rust.</p>
          <Code>{`git clone https://github.com/only1angelnath/Bulwark && cd Bulwark
cp .env.example .env && npm install
npm run bulwark -- --help
npm run bulwark -- audit CBYW572RD2FKDPBV5I24IT25X4JOS6TDLRUN5NCYVCYQFFZ4XMXLCH6W
npm run demo                  # API and web app
cargo test -p guard-vault     # contract tests`}</Code>
          <T head={['Command', 'Does']} rows={[['scan, audit, status', 'Read only'], ['plan', 'Prints migration steps and unsigned XDR'], ['keygen', 'New testnet account and ML-DSA keys'], ['migrate', 'Shows the plan; signs only with --yes']]} />
        </S>
        <S id="limits" title="Security and limits">
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>Testnet only and not independently audited. The transaction fee payer still signs with Ed25519.</li>
            <li>Transaction source accounts and fee payers still sign with Ed25519.</li>
            <li>The lockout guard counts signers. It cannot tell whether you still hold a key or can sign with it.</li>
            <li>In Hybrid, transfers still need only the wallet key.</li>
            <li>Vault storage lifetime is extended by admin calls. A long-idle vault may need its entries restored.</li>
            <li>The Auditor does not review verifier or policy contract code.</li>
          </ul>
        </S>
        </main>
      </div>
    </div>
  )
}

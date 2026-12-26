import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

const card = 'rounded-2xl border border-[var(--ink-3)]/20 bg-[var(--surface)]'

function S({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className={`${card} scroll-mt-4 space-y-4 p-5 sm:p-7`}><h2 className="text-xl font-semibold">{title}</h2>{children}</section>
}
function T({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr>{head.map((h) => <th key={h} className="border-b border-[var(--ink-3)]/30 py-2 pr-4">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i} className="border-b border-[var(--ink-3)]/10 py-2 pr-4 align-top">{c}</td>)}</tr>)}</tbody>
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
const Code = ({ children }: { children: string }) => <pre className="overflow-x-auto rounded-xl bg-[var(--surface-2)] p-4 text-xs">{children}</pre>

const toc = [['problem', 'The problem'], ['architecture', 'Architecture'], ['contract', 'Guard Vault contract'], ['auth', 'Authorization'], ['migration', 'Migration'], ['auditor', 'Bypass Auditor'], ['scanner', 'Scanner'], ['keys', 'Keys and recovery'], ['api', 'HTTP API'], ['cli', 'CLI and local setup'], ['limits', 'Security and limits']]

export default function Docs() {
  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)]">
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 text-lg font-semibold"><img src="/brand/bulwark-mark.svg" alt="" className="h-10 w-10" />Bulwark</Link>
            <Link to="/dashboard" className="rounded-xl bg-[var(--pq)] px-4 py-2 text-sm font-semibold text-white">Open dashboard</Link>
          </div>
          <h1 className="text-3xl font-semibold">Technical documentation</h1>
          <p>Post-quantum readiness for Stellar accounts. Testnet only, unaudited.</p>
          <nav className="flex flex-wrap gap-2 text-sm">{toc.map(([id, label]) => <a key={id} href={`#${id}`} className={`${card} px-3 py-1`}>{label}</a>)}</nav>
        </header>

        <S id="problem" title="The problem">
          <p>Stellar Protocol 30 lets contracts verify ML-DSA signatures. Adding an ML-DSA signer is not the same as requiring it. If any other path authorizes an action with only a classical key, an attacker who can forge that key uses that path.</p>
          <Flow steps={[['Scan', 'What can one classical key do?'], ['Audit', 'Is there a way around the PQ key?'], ['Prove', 'Can the PQ key really sign?'], ['Enforce', 'Require it, after a delay']]} />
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
            <li>Testnet only and not independently audited. Nothing here is quantum-proof.</li>
            <li>Transaction source accounts and fee payers still sign with Ed25519.</li>
            <li>The lockout guard counts signers. It cannot tell whether you still hold a key or can sign with it.</li>
            <li>In Hybrid, transfers still need only the wallet key.</li>
            <li>Vault storage lifetime is extended by admin calls. A long-idle vault may need its entries restored.</li>
            <li>The Auditor does not review verifier or policy contract code.</li>
          </ul>
        </S>
      </div>
    </div>
  )
}

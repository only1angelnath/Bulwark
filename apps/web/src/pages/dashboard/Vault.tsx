import ContractLookup, { card } from '../../components/dashboard/ContractLookup'
import { getVaultStatus } from '../../lib/api'

const PHASES = ['Legacy', 'PqAdded', 'CanaryOk', 'Hybrid', 'Strict']

export default function GuardVault() {
  return (
    <ContractLookup
      title="Guard Vault"
      intro="Live phase and signers of a deployed vault. Migration is signed from the Bulwark CLI."
      action="Read vault"
      example="CAZEAHXXLJHEAM2JK5MNPUIW4ZNPBZF64LUY2YOXK7FSMMEKCSAEXCJZ"
      load={getVaultStatus}
    >
      {(vault) => (
        <>
          <section className={card}>
            <ol className="flex flex-wrap gap-2">
              {PHASES.map((phase) => (
                <li
                  key={phase}
                  aria-current={phase === vault.phase ? 'step' : undefined}
                  className={`rounded-full px-4 py-2 text-sm ${phase === vault.phase ? 'bg-[var(--pq)] font-semibold text-white' : 'bg-[var(--surface-2)] text-[var(--ink-3)]'}`}
                >
                  {phase}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-[var(--ink-2)]">{vault.nextAction}</p>
            {vault.pending && (
              <p className="mt-2 text-sm">Pending change to {vault.pending.target}: {vault.pending.ledgersRemaining} ledgers left.</p>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold">{vault.counts.classical} classical and {vault.counts.pq} ML-DSA signer(s)</h2>
            <ul className="mt-3 space-y-2">
              {vault.signers.map((signer) => (
                <li key={signer.id} className="break-all font-mono text-xs text-[var(--ink-2)]">{signer.alg} · {signer.id}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-[var(--ink-3)]">
              {vault.canary ? `Canary recorded at ledger ${vault.canary.ledger}.` : 'No canary recorded.'} Read at ledger {vault.scannedAtLedger}.
            </p>
          </section>
        </>
      )}
    </ContractLookup>
  )
}

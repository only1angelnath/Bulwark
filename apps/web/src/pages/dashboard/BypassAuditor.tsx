import ContractLookup, { card } from '../../components/dashboard/ContractLookup'
import { getAudit } from '../../lib/api'

export default function BypassAuditor() {
  return (
    <ContractLookup
      title="Bypass Auditor"
      intro="Checks whether any authorization path on a smart account avoids ML-DSA."
      action="Audit account"
      example="CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO"
      load={getAudit}
    >
      {(audit) => (
        <>
          <section className={card}>
            <h2 className={`text-xl font-semibold ${audit.protected ? 'text-emerald-500' : 'text-red-500'}`}>
              {audit.protected ? 'No bypass found in what was checked' : 'Not protected'}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-3)]">
              {audit.rules.length} rule(s), {audit.findings.length} finding(s), ledger {audit.scannedAtLedger}
            </p>
          </section>

          {audit.findings.map((finding, index) => (
            <section key={`${finding.id}-${index}`} className={card}>
              <p className="text-xs font-semibold uppercase text-[var(--pq)]">
                {finding.id} · {finding.severity}{finding.ruleId !== null && ` · rule ${finding.ruleId}`}
              </p>
              <h3 className="mt-2 font-semibold">{finding.title}</h3>
              <p className="mt-1 text-sm text-[var(--ink-2)]">{finding.why}</p>
              {finding.fix && <p className="mt-2 text-sm"><strong>Fix:</strong> {finding.fix.description}</p>}
            </section>
          ))}

          <section className={card}>
            <h3 className="font-semibold">What this audit did not check</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--ink-2)]">
              {audit.caveats.map((caveat) => <li key={caveat}>{caveat}</li>)}
            </ul>
          </section>
        </>
      )}
    </ContractLookup>
  )
}

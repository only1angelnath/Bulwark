import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ShieldCheck,
  ShieldAlert,
  Shield,
  ScanLine,
  Activity,
  FileSearch,
  Layers3,
  ChevronDown,
  AlertTriangle,
  Fingerprint,
  CheckCircle2,
  CircleAlert,
  Info,
} from 'lucide-react'

import FixTx from '../../components/dashboard/FixTx'
import LiveDemo from '../../components/dashboard/LiveDemo'
import FixLabel from '../../components/dashboard/FixLabel'
import RuleMap from '../../components/dashboard/RuleMap'
import ContractLookup from '../../components/dashboard/ContractLookup'
import { getAudit } from '../../lib/api'

import './BypassAuditor.css'

/** Testnet fixtures from deployments/testnet-audit.json: first protected, then three kinds of bypass. */
const EXAMPLES = [
  ['CDIEW6C4LOYAQ3HCVO2RVNE4J5NQZDR67GU7ZGQ5FXG4MZUXEA6EUIOO'],
  [
    'CBYW572RD2FKDPBV5I24IT25X4JOS6TDLRUN5NCYVCYQFFZ4XMXLCH6W',
    'CBTATIF44HUFOE7K76BIJQLJXYDYIDXRFH7DQX5WA2RBCL55PGORII4N',
    'CDOXPRNUXKL76PRTS5OEVNUQZLU5TD6D6N7KNW7UIAXNEPSLGCROQZYQ',
  ],
]

function BypassAuditor() {
  const [demo, setDemo] = useState(false)

  return (
    <ContractLookup
      title="Bypass Auditor"
      intro="Checks whether any authorization path on a smart account avoids ML-DSA."
      action="Audit account"
      examples={EXAMPLES}
      actions={(clear) => (
        <button type="button" disabled={demo} onClick={() => { clear(); setDemo(true) }} className="rounded-xl border border-[var(--pq)] px-4 py-3 text-sm font-semibold text-[var(--pq)] disabled:opacity-50">
          Run live demo
        </button>
      )}
      panel={demo && <LiveDemo />}
      load={getAudit}
    >
      {(audit) => (
        <AuditResults audit={audit} />
      )}
    </ContractLookup>
  )
}

type AuditResult = Awaited<ReturnType<typeof getAudit>>

function AuditResults({ audit }: { audit: AuditResult }) {
  const reducedMotion = useReducedMotion()
  const [showCaveats, setShowCaveats] = useState(false)

  const isProtected = audit.protected

  const entrance = (delay = 0) => ({
    initial: reducedMotion
      ? false
      : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: 0.45,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  })

  const metrics = [
    {
      label: 'Rules checked',
      value: audit.rules.length,
      icon: Layers3,
    },
    {
      label: 'Findings',
      value: audit.findings.length,
      icon: FileSearch,
    },
    {
      label: 'Ledger',
      value: audit.scannedAtLedger,
      icon: Activity,
    },
  ]

  return (
    <div className="ba-results">
      {/* AUDIT STATUS */}

      <motion.section
        {...entrance()}
        className={`ba-status ${
          isProtected ? 'ba-status--clear' : 'ba-status--risk'
        }`}
      >
        <div className="ba-status-glow" />

        <div className="ba-status-content">
          <div className="ba-status-top">
            <div className="ba-status-icon">
              {isProtected ? (
                <ShieldCheck size={30} strokeWidth={1.7} />
              ) : (
                <ShieldAlert size={30} strokeWidth={1.7} />
              )}
            </div>

            <div className="ba-status-copy">
              <div className="ba-eyebrow">
                <ScanLine size={14} />
                AUDIT RESULT
              </div>

              <h2 className="ba-status-title">
                {isProtected
                  ? 'No bypass found'
                  : 'Not protected'}
              </h2>

              <p className="ba-status-description">
                {isProtected
                  ? 'No bypass was found in the authorization paths checked by this audit.'
                  : 'The audit identified a potential bypass in the checked authorization paths.'}
              </p>
            </div>
          </div>

          <div className="ba-status-footer">
            <span className="ba-status-pill">
              <span className="ba-status-dot" />

              {isProtected
                ? 'Checked paths clear'
                : 'Review required'}
            </span>

            <span className="ba-ledger-label">
              <Fingerprint size={14} />
              Ledger {audit.scannedAtLedger}
            </span>
          </div>
        </div>
      </motion.section>

      {/* AUDIT METRICS */}

      <motion.div
        {...entrance(0.1)}
        className="ba-metrics"
      >
        {metrics.map((metric, index) => {
          const Icon = metric.icon

          return (
            <motion.div
              key={metric.label}
              className="ba-metric"
              whileHover={
                reducedMotion ? undefined : { y: -3 }
              }
              transition={{ duration: 0.2 }}
            >
              <div className="ba-metric-icon">
                <Icon size={18} strokeWidth={1.8} />
              </div>

              <div className="ba-metric-value">
                {metric.value}
              </div>

              <div className="ba-metric-label">
                {metric.label}
              </div>

              <span className="ba-metric-index">
                0{index + 1}
              </span>
            </motion.div>
          )
        })}
      </motion.div>

      <RuleMap rules={audit.rules} />

      {/* FINDINGS */}

      <motion.section
        {...entrance(0.2)}
        className="ba-findings"
      >
        <div className="ba-section-heading">
          <div className="ba-heading-icon">
            <FileSearch size={19} />
          </div>

          <div>
            <h3 className="ba-heading">
              Audit findings
            </h3>

            <p className="ba-subheading">
              Results from the evaluated authorization paths.
            </p>
          </div>

          <span className="ba-count">
            {audit.findings.length}
          </span>
        </div>

        {audit.findings.length === 0 ? (
          <div className="ba-empty">
            <div className="ba-empty-icon">
              <CheckCircle2 size={23} />
            </div>

            <div>
              <h4>No findings returned</h4>

              <p>
                The auditor returned no findings for
                the paths it checked.
              </p>
            </div>
          </div>
        ) : (
          <div className="ba-finding-list">
            {audit.findings.map((finding, index) => (
              <motion.article
                key={`${finding.id}-${index}`}
                {...entrance(0.25 + index * 0.07)}
                className="ba-finding-card"
                whileHover={
                  reducedMotion
                    ? undefined
                    : { y: -2 }
                }
              >
                <div className="ba-finding-top">
                  <span className="ba-finding-id">
                    {finding.id}
                  </span>

                  <span className="ba-severity">
                    <AlertTriangle size={13} />
                    {finding.severity}
                  </span>

                  {finding.fix && <FixLabel kind={finding.fix.removeRuleId !== undefined ? 'here' : 'manual'} />}
                </div>

                <h4 className="ba-finding-title">
                  {finding.title}
                </h4>

                <p className="ba-finding-description">
                  {finding.why}
                </p>

                {finding.ruleId !== null && (
                  <div className="ba-rule">
                    Rule {finding.ruleId}
                  </div>
                )}

                {finding.fix && (
                  <div className="ba-fix">
                    <CircleAlert
                      size={17}
                      className="ba-fix-icon"
                    />

                    <div>
                      <strong>Recommended fix</strong>

                      <p>
                        {finding.fix.description}
                      </p>
                      {finding.fix.removeRuleId !== undefined && <FixTx contract={audit.contractId} ruleId={finding.fix.removeRuleId} />}
                    </div>
                  </div>
                )}
              </motion.article>
            ))}
          </div>
        )}
      </motion.section>

      {/* AUDIT LIMITATIONS */}

      <motion.section
        {...entrance(0.3)}
        className="ba-caveats"
      >
        <button
          type="button"
          className="ba-caveat-trigger"
          onClick={() => setShowCaveats(!showCaveats)}
          aria-expanded={showCaveats}
          aria-controls="ba-caveat-content"
        >
          <div className="ba-heading-icon">
            <Info size={19} />
          </div>

          <div className="ba-caveat-heading">
            <strong>Audit limitations</strong>

            <span>
              What this audit did not check
            </span>
          </div>

          <motion.div
            animate={{
              rotate: showCaveats ? 180 : 0,
            }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown size={19} />
          </motion.div>
        </button>

        <motion.div
          id="ba-caveat-content"
          initial={false}
          animate={{
            height: showCaveats ? 'auto' : 0,
            opacity: showCaveats ? 1 : 0,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.25,
          }}
          style={{ overflow: 'hidden' }}
          aria-hidden={!showCaveats}
        >
          <div className="ba-caveat-content">
            {audit.caveats.length > 0 ? (
              audit.caveats.map((caveat, index) => (
                <div
                  className="ba-caveat-item"
                  key={`${caveat}-${index}`}
                >
                  <span className="ba-caveat-marker" />

                  <p>{caveat}</p>
                </div>
              ))
            ) : (
              <p>No limitations were returned.</p>
            )}
          </div>
        </motion.div>
      </motion.section>

      <div className="ba-footer">
        <Shield size={15} />
        Bulwark · Bypass Auditor
      </div>
    </div>
  )
}

export default BypassAuditor
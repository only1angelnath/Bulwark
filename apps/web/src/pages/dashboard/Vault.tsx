import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  ShieldCheck,
  Shield,
  LockKeyhole,
  Layers3,
  Fingerprint,
  KeyRound,
  Clock3,
  Activity,
  Check,
  ChevronDown,
  CircleDot,
  ArrowRight,
  ScanLine,
  Cpu,
  Copy,
  CheckCheck,
  AlertCircle,
} from 'lucide-react'

import { useSearchParams } from 'react-router-dom'
import MyVault from '../../components/dashboard/MyVault'
import ContractLookup from '../../components/dashboard/ContractLookup'
import { getVaultStatus } from '../../lib/api'

import './GuardVault.css'

const PHASES = [
  {
    id: 'Legacy',
    label: 'Legacy',
    description: 'Classical',
  },
  {
    id: 'PqAdded',
    label: 'PQ Added',
    description: 'PQ registered',
  },
  {
    id: 'CanaryOk',
    label: 'Canary OK',
    description: 'Canary recorded',
  },
  {
    id: 'Hybrid',
    label: 'Hybrid',
    description: 'Hybrid phase',
  },
  {
    id: 'Strict',
    label: 'Strict',
    description: 'Strict phase',
  },
  {
    id: 'PqOnly',
    label: 'PQ only (optional)',
    description: 'ML-DSA only',
  },
]

type VaultResult = Awaited<ReturnType<typeof getVaultStatus>>

export default function GuardVault() {
  const [params] = useSearchParams()
  return (
    <>
    <MyVault />
    <ContractLookup
      key={params.get('id') ?? ''}
      title="Guard Vault"
      intro="Live phase and signers of a deployed vault. Your own vault loads by itself; you can also look up any other."
      action="Read vault"
      examples={[['CAFEQFQGKVA5FSCLVRUJX5UUEYEKWHYJYVYCWCFFDFULG63Z6VWWZHHU']]}
      load={getVaultStatus}
    >
      {(vault) => (
        <VaultDashboard audit={vault} />
      )}
    </ContractLookup>
    </>
  )
}

function VaultDashboard({ audit: vault }: { audit: VaultResult }) {
  const reducedMotion = useReducedMotion()

  const [showSigners, setShowSigners] = useState(true)

  // PqOnly is no longer offered, so it only shows for a vault that is already there.
  const steps = PHASES.filter((phase) => phase.id !== 'PqOnly' || vault.phase === 'PqOnly')
  const currentPhaseIndex = steps.findIndex(
    (phase) => phase.id === vault.phase,
  )

  const currentPhase =
    PHASES.find((phase) => phase.id === vault.phase)?.label ??
    vault.phase

  const entrance = (delay = 0) => ({
    initial: reducedMotion
      ? false
      : {
          opacity: 0,
          y: 18,
        },
    animate: {
      opacity: 1,
      y: 0,
    },
    transition: {
      duration: 0.45,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  })

  const metrics = [
    {
      label: 'Classical signers',
      value: vault.counts.classical,
      icon: KeyRound,
      detail: 'Classical authorization',
    },
    {
      label: 'ML-DSA signers',
      value: vault.counts.pq,
      icon: Cpu,
      detail: 'Post-quantum authorization',
    },
    {
      label: 'Total signers',
      value: vault.signers.length,
      icon: Fingerprint,
      detail: 'Registered signer records',
    },
  ]

  return (
    <div className="gv-dashboard">

      {/* VAULT STATUS */}

      <motion.section
        {...entrance()}
        className="gv-hero"
      >
        <div className="gv-hero-decoration" />

        <div className="gv-hero-content">

          <div className="gv-hero-top">

            <div className="gv-vault-icon">
              <ShieldCheck
                size={34}
                strokeWidth={1.6}
              />
            </div>

            <div className="gv-hero-copy">

              <div className="gv-eyebrow">
                <ScanLine size={14} />
                VAULT STATUS
              </div>

              <h2 className="gv-hero-title">
                Guard Vault
              </h2>

              <p className="gv-hero-description">
                Inspect the vault's current migration phase,
                registered signers and recorded canary status.
              </p>

            </div>

          </div>

          <div className="gv-hero-footer">

            <div className="gv-phase-badge">
              <span className="gv-pulse-dot" />
              {currentPhase}
            </div>

            <div className="gv-ledger">
              <Activity size={15} />
              Ledger {vault.scannedAtLedger}
            </div>

          </div>

        </div>
      </motion.section>

      {/* MIGRATION TIMELINE */}

      <motion.section
        {...entrance(0.08)}
        className="gv-panel"
      >

        <div className="gv-section-header">

          <div className="gv-section-icon">
            <Layers3 size={20} />
          </div>

          <div>
            <h3 className="gv-section-title">
              Migration lifecycle
            </h3>

            <p className="gv-section-description">
              Current position in the vault migration process.
            </p>
          </div>

        </div>

        <div className="gv-timeline">

          {steps.map((phase, index) => {

            const active = phase.id === vault.phase

            const completed =
              currentPhaseIndex >= 0 &&
              index < currentPhaseIndex

            return (
              <div
                key={phase.id}
                className={[
                  'gv-step',
                  active ? 'gv-step--active' : '',
                  completed ? 'gv-step--completed' : '',
                ].join(' ')}
                aria-current={active ? 'step' : undefined}
              >

                <div className="gv-step-track">

                  {index < steps.length - 1 && (
                    <div className="gv-step-line" />
                  )}

                  <motion.div
                    className="gv-step-node"
                    initial={false}
                    animate={{
                      scale: active && !reducedMotion ? 1.08 : 1,
                    }}
                    transition={{
                      duration: 0.25,
                    }}
                  >
                    {completed ? (
                      <Check size={17} strokeWidth={2.5} />
                    ) : active ? (
                      <CircleDot size={19} />
                    ) : (
                      <span className="gv-step-number">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    )}
                  </motion.div>

                </div>

                <div className="gv-step-label">
                  {phase.label}
                </div>

                <div className="gv-step-caption">
                  {active
                    ? 'Current phase'
                    : completed
                      ? 'Completed'
                      : 'Upcoming'}
                </div>

              </div>
            )
          })}

        </div>

        <div className="gv-next-action">

          <div className="gv-action-icon">
            <ArrowRight size={19} />
          </div>

          <div>
            <div className="gv-action-label">
              Next action
            </div>

            <p className="gv-action-text">
              {vault.nextAction}
            </p>
          </div>

        </div>

        {vault.pending && (
          <motion.div
            {...entrance(0.12)}
            className="gv-pending"
          >

            <Clock3
              size={20}
              className="gv-pending-icon"
            />

            <div>
              <strong>
                Pending migration
              </strong>

              <p>
                Target: {vault.pending.target}
                {' · '}
                {vault.pending.ledgersRemaining} ledgers remaining.
              </p>
            </div>

          </motion.div>
        )}

      </motion.section>

      {/* SIGNER METRICS */}

      <motion.div
        {...entrance(0.15)}
        className="gv-metrics"
      >

        {metrics.map((metric, index) => {

          const Icon = metric.icon

          return (
            <motion.div
              key={metric.label}
              className="gv-metric-card"
              whileHover={
                reducedMotion
                  ? undefined
                  : { y: -4 }
              }
              transition={{ duration: 0.2 }}
            >

              <div className="gv-metric-top">

                <div className="gv-metric-icon">
                  <Icon size={20} strokeWidth={1.8} />
                </div>

                <span className="gv-metric-index">
                  {String(index + 1).padStart(2, '0')}
                </span>

              </div>

              <div className="gv-metric-value">
                {metric.value}
              </div>

              <div className="gv-metric-label">
                {metric.label}
              </div>

              <div className="gv-metric-detail">
                {metric.detail}
              </div>

            </motion.div>
          )
        })}

      </motion.div>

      {/* SIGNER REGISTRY */}

      <motion.section
        {...entrance(0.2)}
        className="gv-panel gv-registry"
      >

        <button
          type="button"
          className="gv-registry-trigger"
          onClick={() => setShowSigners(!showSigners)}
          aria-expanded={showSigners}
          aria-controls="gv-signer-registry"
        >

          <div className="gv-section-icon">
            <Fingerprint size={21} />
          </div>

          <div className="gv-registry-heading">

            <h3 className="gv-section-title">
              Signer registry
            </h3>

            <p className="gv-section-description">
              Registered authorization signers.
            </p>

          </div>

          <span className="gv-count">
            {vault.signers.length}
          </span>

          <motion.div
            animate={{
              rotate: showSigners ? 180 : 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.2,
            }}
          >
            <ChevronDown size={19} />
          </motion.div>

        </button>

        <AnimatePresence initial={false}>

          {showSigners && (
            <motion.div
              id="gv-signer-registry"
              initial={{
                height: 0,
                opacity: 0,
              }}
              animate={{
                height: 'auto',
                opacity: 1,
              }}
              exit={{
                height: 0,
                opacity: 0,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.25,
              }}
              style={{ overflow: 'hidden' }}
            >

              <div className="gv-signer-list">

                {vault.signers.length === 0 ? (
                  <div className="gv-empty">
                    No signers were returned for this vault.
                  </div>
                ) : (
                  vault.signers.map((signer, index) => (
                    <SignerCard
                      key={signer.id}
                      signer={signer}
                      index={index}
                    />
                  ))
                )}

              </div>

            </motion.div>
          )}

        </AnimatePresence>

      </motion.section>

      {/* CANARY STATUS */}

      <motion.section
        {...entrance(0.25)}
        className="gv-panel"
      >

        <div className="gv-section-header">

          <div className="gv-section-icon">
            <LockKeyhole size={20} />
          </div>

          <div>
            <h3 className="gv-section-title">
              Canary status
            </h3>

            <p className="gv-section-description">
              Recorded canary information for this vault.
            </p>
          </div>

        </div>

        <div
          className={`gv-canary ${
            vault.canary
              ? 'gv-canary--recorded'
              : 'gv-canary--empty'
          }`}
        >

          <div className="gv-canary-icon">
            {vault.canary ? (
              <ShieldCheck size={24} />
            ) : (
              <AlertCircle size={24} />
            )}
          </div>

          <div>

            <h4>
              {vault.canary
                ? 'Canary recorded'
                : 'No canary recorded'}
            </h4>

            <p>
              {vault.canary
                ? `Canary recorded at ledger ${vault.canary.ledger}.`
                : 'The vault currently has no recorded canary.'}
            </p>

          </div>

        </div>

      </motion.section>

      <div className="gv-footer">
        <Shield size={15} />
        Bulwark · Guard Vault
      </div>

    </div>
  )
}

function SignerCard({
  signer,
  index,
}: {
  signer: VaultResult['signers'][number]
  index: number
}) {
  const [copied, setCopied] = useState(false)

  async function copySigner() {
    try {
      await navigator.clipboard.writeText(signer.id)

      setCopied(true)

      window.setTimeout(() => {
        setCopied(false)
      }, 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="gv-signer-card">

      <div className="gv-signer-icon">
        <KeyRound size={19} />
      </div>

      <div className="gv-signer-info">

        <div className="gv-signer-heading">

          <strong>
            Signer {String(index + 1).padStart(2, '0')}
          </strong>

          <span className="gv-algorithm">
            {signer.alg}
          </span>

        </div>

        <p className="gv-signer-id">
          {signer.id}
        </p>

      </div>

      <button
        type="button"
        className="gv-copy-button"
        onClick={copySigner}
        aria-label={copied ? 'Signer ID copied' : 'Copy signer ID'}
        title={copied ? 'Copied' : 'Copy signer ID'}
      >
        {copied ? (
          <CheckCheck size={17} />
        ) : (
          <Copy size={17} />
        )}
      </button>

    </div>
  )
}
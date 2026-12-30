import { NextStep, VaultBanner } from '../../components/dashboard/VaultBanner'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

import {
  ScanSearch,
  ArrowRight,
  AlertTriangle,
  Shield,
  ChevronDown,
  LoaderCircle,
  Wallet,
  Layers3,
  Info,
  Globe,
  Fingerprint,
  Activity,
  CircleDashed,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  Copy,
  Check,
  LockKeyhole,
  Zap,
  CircleCheck,
  CircleX,
  Sparkles,
} from 'lucide-react'

import { useNavigate, useSearchParams } from 'react-router-dom'
import { getScanResult } from '../../lib/api'
import { nextExample } from '../../lib/examples'
import FixLabel, { type FixKind } from '../../components/dashboard/FixLabel'

// ==========================================
// TYPES
// ==========================================

type ScanResult = Awaited<ReturnType<typeof getScanResult>>

type Severity = ScanResult['band']

// ==========================================
// CONSTANTS
// ==========================================

/** Funds can move to a Guard Vault from here. Issuer flags are the issuer's to change. */
const FIX_KIND: Record<string, FixKind> = {
  'single-ed25519-signer': 'here',
  'weak-multisig': 'here',
  'clawback-asset-held': 'issuer',
  'auth-required-asset-held': 'issuer',
}

/** Testnet fixtures from deployments/testnet-scanner.json, each with a different score. */
const EXAMPLES = [
  ['GBQ3ED7R4HHUEE6KSSDUKPJSGWA6P52OYFXJOL2OJEA7PEXDIEZ3JPRK'],
  ['GAGOH4R5A5A6JR355WWQ6ID6DFHQFVLEXMFEYH4UDARQYNMR2ZZEJHSJ'],
  ['GDY672YETESMITLP2YEDBSOQ43OC2J7L7HEQQBDJGLZIAOQIIISHO55T'],
  ['GAWZMIZ3D4DCDJEMR3TR2SZTFVAUQSZUDVPAXGCK63DQVD2B7JZAU65J'],
  ['GBQEDJI6C7DGDGDYWUWGUY7TRDX55CJB2XSCBVXG2KAZOWAX2C7H5K7I'],
]

const ease = [0.22, 1, 0.36, 1] as const

const severityStyles: Record<Severity, string> = {
  info: 'bg-slate-500/10 text-slate-400 border-slate-500/15',
  low: 'bg-sky-500/10 text-sky-500 border-sky-500/15',
  moderate: 'bg-amber-500/10 text-amber-500 border-amber-500/15',
  high: 'bg-orange-500/10 text-orange-500 border-orange-500/15',
  critical: 'bg-red-500/10 text-red-500 border-red-500/15',
}

const scoreColors: Record<Severity, string> = {
  info: '#94A3B8',
  low: '#38BDF8',
  moderate: '#EAB308',
  high: '#F97316',
  critical: '#EF4444',
}

// ==========================================
// SEVERITY BADGE
// ==========================================

function SeverityBadge({
  severity,
}: {
  severity: Severity
}) {
  return (
    <span
      className={`
        inline-flex shrink-0 items-center gap-1.5
        rounded-full border px-3 py-1.5
        text-xs font-semibold capitalize
        ${severityStyles[severity]}
      `}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {severity}
    </span>
  )
}

// ==========================================
// SECTION HEADING
// ==========================================

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Shield
  title: string
  description: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className="
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-xl border border-[var(--pq)]/15
          bg-[var(--pq)]/10 text-[var(--pq)]
        "
      >
        <Icon size={20} strokeWidth={1.8} />
      </div>

      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">
          {title}
        </h2>

        <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-3)] sm:text-sm">
          {description}
        </p>
      </div>
    </div>
  )
}

// ==========================================
// RISK SCORE RING
// ==========================================

function RiskScoreRing({
  score,
  severity,
}: {
  score: number
  severity: Severity
}) {
  const reduceMotion = useReducedMotion()

  const radius = 54
  const circumference = 2 * Math.PI * radius
  const safeScore = Math.min(100, Math.max(0, score))
  const offset = circumference - (safeScore / 100) * circumference

  return (
    <div className="relative mx-auto h-40 w-40 shrink-0">
      <svg
        viewBox="0 0 128 128"
        className="h-full w-full -rotate-90 overflow-visible"
        role="img"
        aria-label={`Risk score ${safeScore} out of 100`}
      >
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="var(--surface)"
          strokeWidth="10"
        />

        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth="2"
          strokeDasharray="3 5"
        />

        <motion.circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={scoreColors[severity]}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{
            strokeDashoffset: reduceMotion
              ? offset
              : circumference,
          }}
          animate={{
            strokeDashoffset: offset,
          }}
          transition={{
            duration: reduceMotion ? 0 : 1.2,
            ease,
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={safeScore}
          initial={reduceMotion ? false : { opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          className="text-4xl font-semibold tracking-tight text-[var(--ink)]"
        >
          {safeScore}
        </motion.span>

        <span className="mt-1 text-xs text-[var(--ink-3)]">
          out of 100
        </span>
      </div>
    </div>
  )
}

// ==========================================
// SCANNER ANIMATION
// ==========================================

function ScannerAnimation() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <motion.div
        animate={
          reduceMotion
            ? undefined
            : { rotate: 360 }
        }
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="
          absolute inset-0 rounded-full
          border border-dashed border-[var(--pq)]/30
        "
      />

      <motion.div
        animate={
          reduceMotion
            ? undefined
            : { rotate: -360 }
        }
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="
          absolute inset-3 rounded-full
          border border-[var(--pq)]/15
          border-t-[var(--pq)]
        "
      />

      <div
        className="
          relative flex h-20 w-20
          items-center justify-center
          overflow-hidden rounded-2xl
          border border-[var(--pq)]/20
          bg-[var(--pq)]/10
          text-[var(--pq)]
        "
      >
        <Shield size={36} strokeWidth={1.4} />

        {!reduceMotion && (
          <motion.div
            animate={{ y: [-42, 42] }}
            transition={{
              duration: 1.7,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="
              absolute left-0 right-0 top-1/2
              h-px bg-[var(--pq)]
              shadow-[0_0_12px_var(--pq)]
            "
          />
        )}
      </div>

      <motion.div
        animate={
          reduceMotion
            ? undefined
            : { scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }
        }
        transition={{
          duration: 2,
          repeat: Infinity,
        }}
        className="
          absolute right-2 top-3
          h-2 w-2 rounded-full
          bg-[var(--pq)]
        "
      />
    </div>
  )
}

// ==========================================
// INFORMATION TILE
// ==========================================

function InformationTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Globe
  label: string
  value: string | number
}) {
  return (
    <div className="rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4 transition-colors hover:border-[var(--pq)]/20">
      <Icon size={19} className="text-[var(--pq)]" />

      <p className="mt-3 text-xs text-[var(--ink-3)]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold capitalize text-[var(--ink)]">
        {value}
      </p>
    </div>
  )
}

// ==========================================
// SCANNER
// ==========================================

function ReadinessScanner() {
  const reduceMotion = useReducedMotion()

  // Set when the landing page sends an address here.
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const linked = searchParams.get('address')?.trim() ?? ''

  const [address, setAddress] = useState(linked)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(Boolean(linked))
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const requestRef = useRef<AbortController | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      requestRef.current?.abort()

      if (copyTimer.current) {
        clearTimeout(copyTimer.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!linked) return

    const controller = new AbortController()
    requestRef.current = controller

    getScanResult(linked, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult(data)
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to connect to the Bulwark API.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [linked])

  async function handleScan(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const trimmedAddress = address.trim()

    if (!trimmedAddress || loading) return
    if (trimmedAddress.startsWith('C')) return navigate(`/dashboard/auditor?id=${encodeURIComponent(trimmedAddress)}`)

    requestRef.current?.abort()

    const controller = new AbortController()
    requestRef.current = controller

    setLoading(true)
    setError('')
    setResult(null)
    setCopied(false)

    try {
      const data = await getScanResult(
        trimmedAddress,
        controller.signal,
      )

      if (!controller.signal.aborted) {
        setResult(data)
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to the Bulwark API.',
        )
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }

  async function copyAddress() {
    if (!result) return

    try {
      await navigator.clipboard.writeText(result.address)

      setCopied(true)

      if (copyTimer.current) {
        clearTimeout(copyTimer.current)
      }

      copyTimer.current = setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.35,
        ease,
      }}
      className="flex flex-col gap-6"
    >
      {/* PAGE HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pq)]">
            <span className="h-2 w-2 rounded-full bg-[var(--pq)]" />
            Workspace / Scanner
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            Readiness Scanner
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-2)]">
            Explore post-quantum readiness, account exposure,
            and migration assessment results.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--pq)]/15 bg-[var(--pq)]/10 px-3.5 py-2 text-xs font-semibold text-[var(--pq)]">
          <Globe size={15} />
          Testnet
        </div>
      </header>

      {/* SCAN INPUT PANEL */}

      <section className="relative overflow-hidden rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--pq)]/10 blur-[80px]"
        />

        <div className="relative z-10">
          <SectionHeading
            icon={ScanSearch}
            title="New readiness scan"
            description="Enter a Stellar public address to begin."
          />

          <form
            onSubmit={handleScan}
            className="mt-6 flex flex-col gap-4"
          >
            <div>
              <label
                htmlFor="scan-address"
                className="text-sm font-semibold text-[var(--ink)]"
              >
                Stellar public address
              </label>

              <div className="mt-2 flex items-center gap-3 rounded-xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] px-4 transition-colors focus-within:border-[var(--pq)]/50 focus-within:ring-2 focus-within:ring-[var(--pq)]/10">
                <Wallet
                  size={19}
                  className="shrink-0 text-[var(--ink-3)]"
                />

                <input
                  id="scan-address"
                  value={address}
                  onChange={(event) => {
                    setAddress(event.target.value)
                    setError('')
                  }}
                  placeholder="Enter a G-address or C-address"
                  disabled={loading}
                  autoComplete="off"
                  spellCheck={false}
                  required
                  className="min-w-0 flex-1 bg-transparent py-3.5 font-mono text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)] disabled:opacity-60"
                />
              </div>

              <p className="mt-2 text-xs text-[var(--ink-3)]">
                Public addresses only. Never enter a private key
                or recovery phrase.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={loading || !address.trim()}
                className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <ScanSearch size={18} />
                )}

                {loading ? 'Scanning...' : 'Scan account'}

                {!loading && (
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setAddress(nextExample(EXAMPLES, address.trim()))
                  setError('')
                  setResult(null)
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] px-4 py-3 text-sm font-medium text-[var(--ink-2)] transition-colors hover:border-[var(--pq)]/30 hover:text-[var(--pq)] disabled:opacity-50"
              >
                <FlaskConical size={17} />
                Use example
              </button>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/15 bg-red-500/10 p-4 text-sm text-red-500"
              >
                <AlertTriangle size={18} className="shrink-0" />
                {error}
              </motion.div>
            )}
          </form>
        </div>
      </section>


      {/* EMPTY STATE */}

      {!result && !loading && !error && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] px-6 py-10 text-center shadow-[var(--shadow-1)]"
        >
          <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--pq)]/5">
            <div className="absolute inset-2 rounded-full bg-[var(--pq)]/10" />

            <CircleDashed
              size={34}
              strokeWidth={1.5}
              className="relative text-[var(--pq)]"
            />
          </div>

          <h2 className="text-xl font-semibold text-[var(--ink)]">
            Awaiting scan
          </h2>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-3)]">
            Enter a public address or use the example
            to explore the readiness report.
          </p>
        </motion.section>
      )}

      {/* LOADING STATE */}

      {loading && (
        <motion.section
          key="scanner-loading"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
          className="flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-1)]"
        >
          <ScannerAnimation />

          <h2 className="mt-5 text-lg font-semibold text-[var(--ink)]">
            Loading assessment
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--ink-3)]">
            Reading this account from Stellar testnet. This
            takes a few seconds.
          </p>

          <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[var(--pq)]">
            <LoaderCircle size={14} className="animate-spin" />
            Processing request
          </div>
        </motion.section>
      )}

      {/* SCAN RESULTS */}

      {result && result.kind === 'classic' && <VaultBanner key={result.address} address={result.address} />}

      {result && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
            ease,
          }}
          className="flex flex-col gap-5"
        >
          {/* RISK OVERVIEW */}

          <section className="rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading
                icon={Activity}
                title="Risk assessment"
                description="Readiness report summary"
              />

              <SeverityBadge severity={result.band} />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[200px_minmax(0,1fr)]">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-5">
                <RiskScoreRing
                  score={result.score}
                  severity={result.band}
                />

                <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
                  Risk score
                </p>

                <p className="mt-1 text-xs text-[var(--ink-3)]">
                  Lower is better
                </p>
              </div>

              <div className="flex min-w-0 flex-col gap-3">
                <div className="rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--ink-3)]">
                      Account address
                    </span>

                    <button
                      type="button"
                      onClick={copyAddress}
                      aria-label={copied ? 'Address copied' : 'Copy address'}
                      className="inline-flex items-center gap-1.5 rounded-lg p-2 text-xs font-medium text-[var(--ink-3)] transition-colors hover:bg-[var(--pq)]/10 hover:text-[var(--pq)]"
                    >
                      {copied ? (
                        <>
                          <Check size={15} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={15} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <p className="break-all font-mono text-xs leading-relaxed text-[var(--ink)]">
                    {result.address}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  <InformationTile
                    icon={Globe}
                    label="Network"
                    value={result.network}
                  />

                  <InformationTile
                    icon={Fingerprint}
                    label="Account type"
                    value={result.kind}
                  />

                  <InformationTile
                    icon={Layers3}
                    label="Ledger"
                    value={result.scannedAtLedger}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* FINDINGS */}

          <section className="rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading
                icon={FileSearch}
                title="Risk findings"
                description="Assessment factors and supporting evidence."
              />

              <span className="rounded-full border border-[var(--ink-3)]/10 bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-2)]">
                {result.factors.length} {result.factors.length === 1 ? 'finding' : 'findings'}
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {result.factors.length === 0 && (
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-5">
                  <CircleCheck size={20} className="text-[var(--pq)]" />
                  <p className="text-sm text-[var(--ink-3)]">
                    No findings returned.
                  </p>
                </div>
              )}

              {result.factors.map((factor, index) => (
                <motion.details
                  key={factor.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.3,
                    delay: reduceMotion ? 0 : index * 0.04,
                  }}
                  className="group overflow-hidden rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] transition-colors open:border-[var(--pq)]/25"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--pq)]/15 bg-[var(--pq)]/10 text-[var(--pq)]">
                      <Shield size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {factor.title}
                      </p>

                      <p className="mt-1 text-xs text-[var(--ink-3)]">
                        {factor.points} risk points
                      </p>
                    </div>

                    <FixLabel kind={FIX_KIND[factor.id] ?? 'manual'} />
                    <SeverityBadge severity={factor.severity} />

                    <ChevronDown
                      size={18}
                      className="shrink-0 text-[var(--ink-3)] transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>

                  <div className="space-y-4 border-t border-[var(--ink-3)]/10 px-4 pb-4 pt-4 text-sm leading-relaxed text-[var(--ink-2)]">
                    <p>{factor.why}</p>

                    {factor.evidence.length > 0 && (
                      <div className="rounded-xl border border-[var(--ink-3)]/10 bg-[var(--surface)] p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <FileSearch size={16} className="text-[var(--pq)]" />

                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                            Evidence
                          </p>
                        </div>

                        <ul className="space-y-2">
                          {factor.evidence.map((item, evidenceIndex) => (
                            <li
                              key={evidenceIndex}
                              className="flex items-start gap-2 break-all text-sm"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pq)]" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {factor.fix && (
                      <div className="rounded-xl border border-[var(--pq)]/15 bg-[var(--pq)]/10 p-4">
                        <div className="flex items-center gap-2">
                          <Sparkles size={16} className="text-[var(--pq)]" />

                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                            Suggested next step
                          </p>
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                          {factor.fix}
                        </p>
                        {factor.fix?.includes('Guard Vault') && <NextStep address={result.address} />}
                      </div>
                    )}
                  </div>
                </motion.details>
              ))}
            </div>
          </section>

          {/* ASSETS AND MIGRATION */}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {/* ASSET EXPOSURE */}

            <section className="rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-6">
              <SectionHeading
                icon={Wallet}
                title="Asset exposure"
                description="Assets included in the assessment."
              />

              <div className="mt-5 flex flex-col gap-3">
                {result.assets.length === 0 && (
                  <p className="rounded-xl bg-[var(--surface-2)] p-4 text-sm text-[var(--ink-3)]">
                    No assets returned.
                  </p>
                )}

                {result.assets.map((asset, index) => (
                  <div
                    key={`${asset.code}-${asset.issuer}-${index}`}
                    className="rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4 transition-colors hover:border-[var(--pq)]/20"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--pq)]/15 bg-[var(--pq)]/10 text-[var(--pq)]">
                          <Wallet size={19} />
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--ink)]">
                            {asset.code}
                          </p>

                          <div className="mt-1 flex items-center gap-1.5">
                            {asset.migratable ? (
                              <CircleCheck size={13} className="text-[var(--pq)]" />
                            ) : (
                              <CircleX size={13} className="text-orange-500" />
                            )}

                            <p className="text-xs text-[var(--ink-3)]">
                              {asset.migratable
                                ? 'Migratable'
                                : 'Not migratable'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-[var(--ink-3)]">
                          Balance
                        </p>

                        <p className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">
                          {asset.balance}
                        </p>
                      </div>
                    </div>

                    {asset.note && (
                      <p className="mt-3 border-t border-[var(--ink-3)]/10 pt-3 text-sm leading-relaxed text-[var(--ink-2)]">
                        {asset.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* MIGRATION STATUS */}

            <section className="rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-6">
              <SectionHeading
                icon={Layers3}
                title="Migration status"
                description="Reported migration feasibility."
              />

              <div className="mt-5 flex flex-col gap-3">
                <div className="rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-[var(--ink-2)]">
                      Feasibility
                    </span>

                    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${result.migration.feasible ? 'text-[var(--pq)]' : 'text-orange-500'}`}>
                      {result.migration.feasible ? (
                        <CircleCheck size={16} />
                      ) : (
                        <CircleX size={16} />
                      )}

                      {result.migration.feasible ? 'Feasible' : 'Blocked'}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4">
                  <div className="flex items-center gap-2">
                    <Zap size={17} className="text-[var(--pq)]" />

                    <span className="text-xs text-[var(--ink-3)]">
                      Estimated fee
                    </span>
                  </div>

                  <p className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
                    {result.migration.estimatedFeeXlm} XLM
                  </p>
                </div>

                {result.migration.blockers.length > 0 && (
                  <div className="rounded-2xl border border-amber-500/15 bg-amber-500/10 p-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={17} className="text-amber-500" />

                      <p className="text-sm font-semibold text-amber-500">
                        Migration blockers
                      </p>
                    </div>

                    <ul className="mt-3 space-y-2">
                      {result.migration.blockers.map((blocker, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2 text-sm leading-relaxed text-[var(--ink-2)]"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          {blocker}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* LIMITATIONS */}

          <section className="rounded-[24px] border border-[var(--ink-3)]/10 bg-[var(--surface)] p-5 shadow-[var(--shadow-1)] sm:p-6">
            <SectionHeading
              icon={AlertTriangle}
              title="Assessment limitations"
              description="Important context for interpreting this report."
            />

            <div className="mt-5 rounded-2xl border border-[var(--ink-3)]/10 bg-[var(--surface-2)] p-4">
              {result.caveats.length === 0 ? (
                <p className="text-sm text-[var(--ink-3)]">
                  No additional limitations returned.
                </p>
              ) : (
                <ul className="space-y-3">
                  {result.caveats.map((caveat, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-2)]"
                    >
                      <Info
                        size={16}
                        className="mt-0.5 shrink-0 text-[var(--pq)]"
                      />

                      {caveat}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* REPORT FOOTER */}

          <div className="flex flex-wrap items-center justify-center gap-2 py-2 text-xs text-[var(--ink-3)]">
            <CheckCircle2 size={15} className="text-[var(--pq)]" />
            Read from Stellar testnet
            <span className="text-[var(--ink-3)]/40">•</span>
            <LockKeyhole size={13} />
            Public address only
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

export default ReadinessScanner

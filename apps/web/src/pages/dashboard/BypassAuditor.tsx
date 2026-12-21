import { useState } from 'react'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'

import {
  ShieldCheck,
  ScanSearch,
  AlertTriangle,
  FileSearch,
  FlaskConical,
  Clock3,
  ChevronDown,
  LoaderCircle,
  Info,
  Activity,
  RotateCcw,
  Layers3,
  CheckCircle2,
  FileText,
} from 'lucide-react'

// ==========================================
// TYPES
// ==========================================

type Severity = 'high' | 'medium' | 'low' | 'info'

type Finding = {
  id: string
  title: string
  description: string
  severity: Severity
  category: string
}

type AuditResult = {
  id: string
  timestamp: string
  findings: Finding[]
}

// ==========================================
// DEMO DATA
// ==========================================

const demoFindings: Finding[] = [
  {
    id: 'BA-001',
    title: 'Authorization review required',
    description:
      'This example represents an authorization concern that would require manual review.',
    severity: 'high',
    category: 'Authorization',
  },
  {
    id: 'BA-002',
    title: 'Policy configuration review',
    description:
      'This example represents a policy configuration item requiring further verification.',
    severity: 'medium',
    category: 'Policy',
  },
  {
    id: 'BA-003',
    title: 'Additional evidence requested',
    description:
      'This example represents an incomplete evidence record.',
    severity: 'low',
    category: 'Evidence',
  },
]

const severityStyles: Record<
  Severity,
  {
    label: string
    color: string
    background: string
  }
> = {
  high: {
    label: 'High',
    color: '#F87171',
    background: 'rgba(248,113,113,0.12)',
  },
  medium: {
    label: 'Medium',
    color: '#FBBF24',
    background: 'rgba(251,191,36,0.12)',
  },
  low: {
    label: 'Low',
    color: '#A78BFA',
    background: 'rgba(167,139,250,0.12)',
  },
  info: {
    label: 'Informational',
    color: '#94A3B8',
    background: 'rgba(148,163,184,0.12)',
  },
}

// ==========================================
// ANIMATED AUDIT EMBLEM
// ==========================================

function AuditEmblem({
  loading,
}: {
  loading: boolean
}) {
  const reduceMotion = useReducedMotion()

  return (
    <div
      className="relative flex size-36 shrink-0 items-center justify-center sm:size-44"
      aria-hidden="true"
    >
      {/* Ambient glow */}
      <motion.div
        className="absolute inset-4 rounded-full bg-[#7655E8]/25 blur-2xl"
        animate={
          reduceMotion
            ? {}
            : {
                opacity: [0.4, 0.9, 0.4],
                scale: [0.9, 1.1, 0.9],
              }
        }
        transition={{
          duration: 4,
          repeat: Infinity,
        }}
      />

      {/* Outer orbital ring */}
      <motion.div
        className="absolute inset-0 rounded-full border border-dashed border-[#8AB4FF]/35"
        animate={reduceMotion ? {} : { rotate: 360 }}
        transition={{
          duration: loading ? 5 : 28,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8AB4FF] shadow-[0_0_12px_#8AB4FF]" />
      </motion.div>

      {/* Inner orbital ring */}
      <motion.div
        className="absolute inset-4 rounded-full border border-[#9A83FF]/35"
        animate={reduceMotion ? {} : { rotate: -360 }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <span className="absolute bottom-0 left-1/2 size-1.5 rounded-full bg-[#B7A8FF] shadow-[0_0_10px_#B7A8FF]" />
      </motion.div>

      {/* Self-drawing shield */}
      <svg
        viewBox="0 0 120 120"
        className="relative size-24 sm:size-28"
        fill="none"
      >
        <motion.path
          d="M60 10 L100 26 V56 C100 80 82 98 60 110 C38 98 20 80 20 56 V26 Z"
          stroke="#8AB4FF"
          strokeWidth="2.5"
          strokeLinejoin="round"
          initial={
            reduceMotion
              ? false
              : { pathLength: 0, opacity: 0 }
          }
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.2 }}
        />

        <motion.path
          d="M60 21 L90 33 V55 C90 73 77 88 60 98 C43 88 30 73 30 55 V33 Z"
          stroke="#9A83FF"
          strokeWidth="1.5"
          strokeOpacity=".55"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, delay: 0.3 }}
        />

        <motion.circle
          cx="54"
          cy="51"
          r="13"
          stroke="#B7A8FF"
          strokeWidth="3"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, delay: 0.7 }}
        />

        <motion.path
          d="M64 61 L79 76"
          stroke="#B7A8FF"
          strokeWidth="4"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, delay: 1.2 }}
        />
      </svg>
    </div>
  )
}

// ==========================================
// SEVERITY BADGE
// ==========================================

function SeverityBadge({
  severity,
}: {
  severity: Severity
}) {
  const style = severityStyles[severity]

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
      style={{
        color: style.color,
        background: style.background,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: style.color }}
      />

      {style.label}
    </span>
  )
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  label,
  value,
  icon,
  color,
  index,
}: {
  label: string
  value: number
  icon: React.ReactNode
  color: string
  index: number
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 18 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: reduceMotion ? 0 : index * 0.08,
      }}
      whileHover={reduceMotion ? {} : { y: -3 }}
      className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div
        className="absolute inset-x-0 top-0 h-0.5"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        }}
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-[var(--ink-2)]">
          {label}
        </span>

        <div
          className="flex size-10 items-center justify-center rounded-xl"
          style={{
            color,
            background: `${color}18`,
          }}
        >
          {icon}
        </div>
      </div>

      <div className="mt-5 text-3xl font-semibold tracking-tight text-[var(--ink)]">
        {value}
      </div>
    </motion.div>
  )
}

// ==========================================
// FINDING CARD
// ==========================================

function FindingCard({
  finding,
  index,
}: {
  finding: Finding
  index: number
}) {
  const [expanded, setExpanded] = useState(false)
  const reduceMotion = useReducedMotion()
  const style = severityStyles[finding.severity]

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: reduceMotion ? 0 : index * 0.08,
      }}
      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
    >
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-[var(--surface-2)] sm:p-5"
      >
        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            color: style.color,
            background: style.background,
          }}
        >
          <AlertTriangle size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 text-xs text-[var(--ink-3)]">
            {finding.id} · {finding.category}
          </div>

          <h3 className="font-semibold text-[var(--ink)]">
            {finding.title}
          </h3>
        </div>

        <div className="hidden sm:block">
          <SeverityBadge severity={finding.severity} />
        </div>

        <motion.span
          animate={{ rotate: expanded ? 180 : 0 }}
          className="text-[var(--ink-3)]"
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--border)] p-5">
              <div className="mb-3 sm:hidden">
                <SeverityBadge severity={finding.severity} />
              </div>

              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
                <FileText size={14} />
                Finding details
              </div>

              <p className="text-sm leading-6 text-[var(--ink-2)]">
                {finding.description}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function BypassAuditor() {
  const reduceMotion = useReducedMotion()

  const [result, setResult] =
    useState<AuditResult | null>(null)

  const [loading, setLoading] = useState(false)
  const [animationKey, setAnimationKey] = useState(0)

  function runDemo() {
    if (loading) return

    setLoading(true)

    window.setTimeout(() => {
      setResult({
        id: `DEMO-${Date.now()}`,
        timestamp: new Date().toLocaleString(),
        findings: demoFindings,
      })

      setLoading(false)
    }, 900)
  }

  function resetDemo() {
    setResult(null)
    setAnimationKey((key) => key + 1)
  }

  const findings = result?.findings ?? []

  const highCount = findings.filter(
    (item) => item.severity === 'high',
  ).length

  const mediumCount = findings.filter(
    (item) => item.severity === 'medium',
  ).length

  const lowCount = findings.filter(
    (item) => item.severity === 'low',
  ).length

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-8"
    >
      {/* HEADER */}

      <div>
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pq)]">
          <ShieldCheck size={16} />
          Audit workspace
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] md:text-4xl">
            Bypass Auditor
          </h1>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--pq)]">
            <FlaskConical size={13} />
            Demo mode
          </span>
        </div>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-2)] md:text-base">
          Explore sample audit findings, severity
          indicators and report details.
        </p>
      </div>

      {/* DEMO NOTICE */}

      <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
          <Info size={18} />
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">
            Demonstration environment
          </p>

          <p className="mt-1 text-sm leading-6 text-[var(--ink-2)]">
            Results are simulated and do not represent
            a live security assessment.
          </p>
        </div>
      </div>

      {/* AUDIT CONTROL PANEL */}

      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
        {/* Technical grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `
              linear-gradient(#8AB4FF 1px, transparent 1px),
              linear-gradient(90deg, #8AB4FF 1px, transparent 1px)
            `,
            backgroundSize: '28px 28px',
          }}
        />

        {/* Ambient lighting */}
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[#7655E8]/20 blur-3xl" />

        {/* Scanning beam */}
        {loading && !reduceMotion && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#8AB4FF] to-transparent"
            style={{
              boxShadow: '0 0 18px 3px #8AB4FF55',
            }}
            animate={{ top: ['0%', '100%'] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        )}

        <div className="relative flex flex-col items-center gap-6 p-6 md:flex-row md:p-8">
          <AuditEmblem
            key={animationKey}
            loading={loading}
          />

          <div className="flex-1 text-center md:text-left">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#9A83FF]/25 bg-[#7655E8]/10 px-3 py-1 text-xs font-medium text-[var(--pq)]">
              <motion.span
                className="size-2 rounded-full bg-[#9A83FF]"
                animate={
                  loading && !reduceMotion
                    ? { opacity: [1, 0.3, 1] }
                    : {}
                }
                transition={{
                  duration: 1,
                  repeat: Infinity,
                }}
              />

              {loading
                ? 'Loading sample'
                : result
                  ? 'Report loaded'
                  : 'Ready'}
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Audit preview
            </h2>

            <p className="mt-2 max-w-lg text-sm leading-6 text-[var(--ink-2)]">
              Load a sample audit report to explore
              the findings interface and report layout.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
              <button
                type="button"
                onClick={runDemo}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--pq)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
              >
                {loading ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <ScanSearch size={18} />
                )}

                {loading
                  ? 'Loading demo...'
                  : 'Run demo audit'}
              </button>

              {result && (
                <button
                  type="button"
                  onClick={resetDemo}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* RESULTS */}

      <AnimatePresence mode="wait">
        {result ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* REPORT HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
                  <Layers3 size={20} />
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-[var(--ink)]">
                    Audit overview
                  </h2>

                  <p className="text-xs text-[var(--ink-3)]">
                    {result.id}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--ink-3)]">
                <Clock3 size={14} />
                {result.timestamp}
              </div>
            </div>

            {/* STATISTICS */}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard
                label="Total findings"
                value={findings.length}
                icon={<FileSearch size={20} />}
                color="#A78BFA"
                index={0}
              />

              <StatCard
                label="High severity"
                value={highCount}
                icon={<AlertTriangle size={20} />}
                color="#F87171"
                index={1}
              />

              <StatCard
                label="Medium severity"
                value={mediumCount}
                icon={<Activity size={20} />}
                color="#FBBF24"
                index={2}
              />

              <StatCard
                label="Low severity"
                value={lowCount}
                icon={<CheckCircle2 size={20} />}
                color="#A78BFA"
                index={3}
              />
            </div>

            {/* SEVERITY DISTRIBUTION */}

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h3 className="font-semibold text-[var(--ink)]">
                Severity distribution
              </h3>

              <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                {[
                  { count: highCount, color: '#F87171' },
                  { count: mediumCount, color: '#FBBF24' },
                  { count: lowCount, color: '#A78BFA' },
                ].map((item, index) => (
                  <motion.div
                    key={item.color}
                    initial={{ width: 0 }}
                    animate={{
                      width: `${
                        findings.length
                          ? (item.count / findings.length) * 100
                          : 0
                      }%`,
                    }}
                    transition={{
                      duration: 0.7,
                      delay: index * 0.1,
                    }}
                    style={{ background: item.color }}
                  />
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-4">
                {[
                  ['High', highCount, '#F87171'],
                  ['Medium', mediumCount, '#FBBF24'],
                  ['Low', lowCount, '#A78BFA'],
                ].map(([label, count, color]) => (
                  <div
                    key={String(label)}
                    className="flex items-center gap-2 text-xs text-[var(--ink-2)]"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ background: String(color) }}
                    />

                    {label}: {count}
                  </div>
                ))}
              </div>
            </div>

            {/* FINDINGS */}

            <div className="flex flex-col gap-3">
              <div className="mb-1 flex items-center gap-2">
                <FileSearch
                  size={20}
                  className="text-[var(--pq)]"
                />

                <h2 className="text-xl font-semibold text-[var(--ink)]">
                  Audit findings
                </h2>

                <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs text-[var(--ink-2)]">
                  {findings.length}
                </span>
              </div>

              {findings.map((finding, index) => (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  index={index}
                />
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center"
          >
            <motion.div
              className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--pq)]"
              animate={
                reduceMotion
                  ? {}
                  : { y: [0, -5, 0] }
              }
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <FileSearch size={30} />
            </motion.div>

            <h3 className="text-lg font-semibold text-[var(--ink)]">
              No audit report loaded
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--ink-2)]">
              Run the demo audit to preview sample
              findings, severity indicators and
              the report layout.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
import { useId, useState } from 'react'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'

import {
  LockKeyhole,
  ShieldCheck,
  ShieldAlert,
  Activity,
  Clock3,
  ChevronDown,
  Fingerprint,
  CircleHelp,
  RefreshCw,
  Layers3,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react'

const overview = [
  {
    label: 'Vault status',
    value: 'Demo mode',
    description: 'Presentation environment',
    icon: LockKeyhole,
  },
  {
    label: 'Current profile',
    value: 'Hybrid preview',
    description: 'Illustrative configuration',
    icon: Layers3,
  },
  {
    label: 'Last activity',
    value: 'Not recorded',
    description: 'No live vault activity',
    icon: Clock3,
  },
  {
    label: 'Environment',
    value: 'Simulation',
    description: 'No live operations',
    icon: Activity,
  },
]

const activities = [
  {
    title: 'Vault interface opened',
    detail: 'Demo session initialized',
    time: 'Current session',
    icon: LockKeyhole,
  },
  {
    title: 'Overview displayed',
    detail: 'Vault dashboard loaded',
    time: 'Current session',
    icon: Layers3,
  },
  {
    title: 'Demo environment selected',
    detail: 'Live operations are unavailable',
    time: 'Current session',
    icon: Activity,
  },
]

function VaultEmblem() {
  const reduceMotion = useReducedMotion()
  const id = useId().replace(/:/g, '')

  return (
    <div
      className="relative flex size-44 items-center justify-center sm:size-52"
      aria-hidden="true"
    >
      {/* Ambient glow */}
      <motion.div
        className="absolute inset-5 rounded-full bg-[#7655E8]/25 blur-3xl"
        animate={
          reduceMotion
            ? { opacity: 0.7 }
            : { opacity: [0.4, 0.9, 0.4], scale: [0.9, 1.1, 0.9] }
        }
        transition={{ duration: 5, repeat: Infinity }}
      />

      {/* Outer orbital ring */}
      <motion.div
        className="absolute inset-0 rounded-full border border-dashed border-[#8AB4FF]/30"
        animate={reduceMotion ? {} : { rotate: 360 }}
        transition={{
          duration: 35,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8AB4FF] shadow-[0_0_12px_#8AB4FF]" />
      </motion.div>

      {/* Inner orbital ring */}
      <motion.div
        className="absolute inset-4 rounded-full border border-[#7655E8]/40"
        animate={reduceMotion ? {} : { rotate: -360 }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <span className="absolute bottom-0 left-1/2 size-1.5 rounded-full bg-[#B7A8FF] shadow-[0_0_10px_#B7A8FF]" />
      </motion.div>

      {/* Vault drawing */}
      <svg
        viewBox="0 0 120 120"
        className="relative size-28 sm:size-32"
        fill="none"
      >
        <defs>
          <linearGradient
            id={`${id}-stroke`}
            x1="15"
            y1="10"
            x2="105"
            y2="110"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8AB4FF" />
            <stop offset="1" stopColor="#9A83FF" />
          </linearGradient>
        </defs>

        <motion.path
          d="M60 10 L100 26 V56 C100 80 82 98 60 110 C38 98 20 80 20 56 V26 Z"
          stroke={`url(#${id}-stroke)`}
          strokeWidth="2.5"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
        />

        <motion.path
          d="M60 20 L91 33 V55 C91 74 78 89 60 99 C42 89 29 74 29 55 V33 Z"
          stroke="#8AB4FF"
          strokeOpacity=".35"
          strokeWidth="1.5"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.3, delay: 0.3 }}
        />

        <motion.path
          d="M48 52 V43 A12 12 0 0 1 72 43 V52"
          stroke="#B7A8FF"
          strokeWidth="3"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.8 }}
        />

        <motion.rect
          x="42"
          y="52"
          width="36"
          height="27"
          rx="6"
          stroke="#8AB4FF"
          strokeWidth="3"
          fill="#7655E8"
          fillOpacity=".12"
          initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 1 }}
        />

        <motion.circle
          cx="60"
          cy="63"
          r="3"
          fill="#B7A8FF"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
        />

        <motion.path
          d="M60 65 V71"
          stroke="#B7A8FF"
          strokeWidth="3"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 1.5, duration: 0.3 }}
        />
      </svg>
    </div>
  )
}

function GuardVault() {
  const [showDetails, setShowDetails] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [notice, setNotice] = useState('')
  const [visualKey, setVisualKey] = useState(0)
  const reduceMotion = useReducedMotion()

  const fadeUp = {
    initial: reduceMotion ? false : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.45 },
  }

  return (
    <div className="min-h-screen space-y-7 pb-10">
      {/* Header */}
      <motion.div
        {...fadeUp}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm text-[var(--ink-3)]">
            <LockKeyhole size={15} />
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[var(--ink-2)]">Guard Vault</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            Guard Vault
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--ink-2)]">
            Explore the vault interface and its illustrative configuration.
          </p>
        </div>

        <button
          onClick={() => {
            setVisualKey((key) => key + 1)
            setNotice(
              'Preview refreshed. No live vault operation was performed.',
            )
          }}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
        >
          <RefreshCw size={15} />
          Refresh view
        </button>
      </motion.div>

      {/* Demo notice */}
      <motion.div
        {...fadeUp}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
            <CircleHelp size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Demonstration environment
            </p>
            <p className="mt-1 text-sm leading-6 text-[var(--ink-2)]">
              This page displays illustrative information only. It is not
              connected to a live vault and does not perform key operations.
            </p>
          </div>

          <button
            onClick={() => setShowInfo(!showInfo)}
            aria-label="Toggle demonstration details"
            aria-expanded={showInfo}
            className="shrink-0 rounded-lg p-2 text-[var(--ink-3)] transition hover:bg-[var(--surface-2)]"
          >
            <ChevronDown
              size={18}
              className={`transition-transform ${
                showInfo ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        <AnimatePresence>
          {showInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm leading-6 text-[var(--ink-2)]">
                All values on this screen are presentation placeholders.
                No cryptographic keys, transactions, or account settings
                are accessed.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overview.map((item, index) => {
          const Icon = item.icon

          return (
            <motion.div
              key={item.label}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: reduceMotion ? 0 : index * 0.08,
              }}
              whileHover={reduceMotion ? {} : { y: -3 }}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-[var(--ink-3)]">
                  {item.label}
                </span>

                <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
                  <Icon size={18} />
                </div>
              </div>

              <p className="mt-5 text-xl font-semibold text-[var(--ink)]">
                {item.value}
              </p>

              <p className="mt-1 text-xs text-[var(--ink-3)]">
                {item.description}
              </p>
            </motion.div>
          )
        })}
      </div>

      {/* Main content */}
      <div className="grid gap-5 xl:grid-cols-[1.4fr_0.9fr]">
        {/* Vault overview */}
        <motion.section
          {...fadeUp}
          className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-5 sm:px-6">
            <div>
              <h2 className="font-semibold text-[var(--ink)]">
                Vault overview
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-3)]">
                Illustrative vault interface
              </p>
            </div>

            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--ink-2)]">
              Preview
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {/* Animated vault panel */}
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]">
              {/* Grid background */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage: `
                    linear-gradient(#8AB4FF 1px, transparent 1px),
                    linear-gradient(90deg, #8AB4FF 1px, transparent 1px)
                  `,
                  backgroundSize: '26px 26px',
                }}
              />

              {/* Ambient lighting */}
              <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full bg-[#7655E8]/15 blur-3xl" />

              {/* Moving light */}
              {!reduceMotion && (
                <motion.div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8AB4FF]/50 to-transparent"
                  animate={{ top: ['0%', '100%'] }}
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                />
              )}

              <div className="relative flex flex-col items-center px-5 py-9 text-center sm:py-12">
                <VaultEmblem key={visualKey} />

                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#7655E8]/30 bg-[#7655E8]/10 px-3 py-1 text-xs font-medium text-[var(--pq)]">
                  <Sparkles size={13} />
                  Demo environment
                </div>

                <h3 className="mt-4 text-xl font-semibold tracking-tight text-[var(--ink)]">
                  Vault preview
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--ink-2)]">
                  Your vault interface will display its configured state
                  here when a supported live integration is available.
                </p>

                <button
                  onClick={() => setShowDetails(!showDetails)}
                  aria-expanded={showDetails}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
                >
                  {showDetails ? 'Hide details' : 'View details'}

                  <ChevronDown
                    size={15}
                    className={`transition-transform ${
                      showDetails ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[var(--border)] p-4">
                      <p className="text-xs text-[var(--ink-3)]">
                        Connection
                      </p>
                      <p className="mt-2 text-sm font-medium text-[var(--ink)]">
                        Not connected
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] p-4">
                      <p className="text-xs text-[var(--ink-3)]">
                        Data source
                      </p>
                      <p className="mt-2 text-sm font-medium text-[var(--ink)]">
                        Demo placeholders
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* Environment panel */}
        <motion.section
          {...fadeUp}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
              <Fingerprint size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-[var(--ink)]">
                Environment
              </h2>
              <p className="text-xs text-[var(--ink-3)]">
                Current display context
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {[
              ['Mode', 'Simulation'],
              ['Live connection', 'Unavailable'],
              ['Vault data', 'Placeholder'],
              ['Operations', 'Disabled'],
            ].map(([label, value], index) => (
              <motion.div
                key={label}
                initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.08 }}
                className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-4"
              >
                <span className="text-sm text-[var(--ink-3)]">
                  {label}
                </span>

                <span className="text-sm font-medium text-[var(--ink)]">
                  {value}
                </span>
              </motion.div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert
                size={18}
                className="mt-0.5 shrink-0 text-[var(--ink-3)]"
              />

              <p className="text-xs leading-5 text-[var(--ink-2)]">
                No live vault connection is established. This screen
                does not verify or guarantee protection.
              </p>
            </div>
          </div>
        </motion.section>
      </div>

      {/* Recent activity */}
      <motion.section
        {...fadeUp}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-5 sm:px-6">
          <div>
            <h2 className="font-semibold text-[var(--ink)]">
              Recent activity
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-3)]">
              Events from this demonstration session
            </p>
          </div>

          <span className="text-xs text-[var(--ink-3)]">
            {activities.length} events
          </span>
        </div>

        <div className="divide-y divide-[var(--border)] px-5 sm:px-6">
          {activities.map((item, index) => {
            const Icon = item.icon

            return (
              <motion.div
                key={item.title}
                initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-4 py-4"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
                  <Icon size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    {item.title}
                  </p>

                  <p className="mt-1 text-xs text-[var(--ink-3)]">
                    {item.detail}
                  </p>
                </div>

                <span className="hidden shrink-0 text-xs text-[var(--ink-3)] sm:block">
                  {item.time}
                </span>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      {/* Notification */}
      <AnimatePresence>
        {notice && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-[var(--pq)]"
            />

            <p className="flex-1 text-sm leading-5 text-[var(--ink-2)]">
              {notice}
            </p>

            <button
              onClick={() => setNotice('')}
              aria-label="Dismiss notification"
              className="text-[var(--ink-3)] hover:text-[var(--ink)]"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default GuardVault
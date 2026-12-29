import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

type HowItWorksPopupProps = {
  isOpen: boolean
  onClose: () => void
}

const RED = '#FF6B6B'
const GREEN = '#4FD1B5'

function Chip({ children, color = 'var(--pq)', delay = 0 }: { children: React.ReactNode; color?: string; delay?: number }) {
  return (
    <motion.span
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="rounded-lg border px-3 py-2 text-xs font-semibold"
      style={{ color, borderColor: color }}
    >
      {children}
    </motion.span>
  )
}

/** One path into the account: which key, and whether it gets through without ML-DSA. */
function Path({ rule, keys, result, color, delay = 0 }: { rule: string; keys: string; result: string; color: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.35 }}
      className="flex w-full items-center gap-2 text-xs"
    >
      <span className="w-16 shrink-0 font-mono text-[var(--ink-3)]">{rule}</span>
      <span className="flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-[var(--ink-2)]">{keys}</span>
      <ArrowRight size={14} style={{ color }} />
      <span className="w-32 shrink-0 rounded-lg border px-3 py-2 font-semibold" style={{ color, borderColor: color }}>{result}</span>
    </motion.div>
  )
}

const steps = [
  {
    title: 'A new key is not enough',
    description: 'You add a post-quantum (ML-DSA) key, but the old key can still act on its own. Anyone who breaks the old key walks around the new one.',
    visual: (
      <>
        <Path rule="Old key" keys="Classical only" result="Gets in" color={RED} delay={0.1} />
        <Path rule="New key" keys="ML-DSA" result="Post-quantum" color={GREEN} delay={0.35} />
      </>
    ),
  },
  {
    title: 'Scan your account',
    description: 'Paste a Stellar G address to get a quantum-risk score, with the reason behind it. No wallet needed.',
    visual: (
      <div className="flex flex-col items-center gap-3">
        <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-4xl font-semibold text-[var(--pq)]">
          G…
        </motion.span>
        <div className="flex gap-2">
          <Chip delay={0.2}>Risk score</Chip>
          <Chip delay={0.35}>Findings</Chip>
          <Chip delay={0.5}>Next step</Chip>
        </div>
      </div>
    ),
  },
  {
    title: 'Find the way around',
    description: 'For smart accounts, the Bypass Auditor checks every rule. A red path lets an action through without ML-DSA, so you know what to remove.',
    visual: (
      <>
        <Path rule="Rule #0" keys="Classical" result="Can skip it" color={RED} delay={0.1} />
        <Path rule="Rule #1" keys="Classical + ML-DSA" result="Needs ML-DSA" color={GREEN} delay={0.35} />
      </>
    ),
  },
  {
    title: 'Tighten in safe steps',
    description: 'A Guard Vault moves forward only after the ML-DSA key has signed on chain and a timelock has passed. In Strict, every action needs both signatures.',
    visual: (
      <div className="flex flex-wrap justify-center gap-2">
        {['Legacy', 'PqAdded', 'CanaryOk', 'Hybrid', 'Strict'].map((phase, i) => (
          <Chip key={phase} delay={i * 0.25} color={phase === 'Strict' ? GREEN : 'var(--pq)'}>{phase}</Chip>
        ))}
      </div>
    ),
  },
  {
    title: 'See it work, live',
    description: 'Create a vulnerable account on testnet, watch the audit turn red, send the fix and watch it turn green. It takes about a minute.',
    visual: (
      <div className="flex items-center gap-3">
        <Chip color={RED}>✕ Not protected</Chip>
        <ArrowRight size={16} className="text-[var(--ink-3)]" />
        <Chip color={GREEN} delay={0.5}>✓ Protected</Chip>
      </div>
    ),
  },
]

function HowItWorksPopup({ isOpen, onClose }: HowItWorksPopupProps) {
  const [current, setCurrent] = useState(0)
  const navigate = useNavigate()
  const step = steps[current]
  const last = current === steps.length - 1

  useEffect(() => {
    if (!isOpen) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setCurrent((n) => Math.min(n + 1, steps.length - 1))
      if (event.key === 'ArrowLeft') setCurrent((n) => Math.max(n - 1, 0))
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [isOpen, onClose])

  function next() {
    if (!last) return setCurrent(current + 1)
    onClose()
    navigate('/dashboard/auditor')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-it-works-title"
            className="relative my-auto w-full max-w-[520px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-6 sm:px-8"
            initial={{ y: 20, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, scale: 0.98 }}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--pq)]">
                How Bulwark works · {current + 1} of {steps.length}
              </p>
              <button type="button" onClick={onClose} aria-label="Close walkthrough" className="rounded-lg border border-[var(--border)] p-2 text-[var(--ink-2)] hover:text-[var(--ink)]">
                <X size={16} />
              </button>
            </div>

            <div key={current} className="mt-4 flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              {step.visual}
            </div>

            <div className="mt-4 flex gap-2">
              {steps.map((s, i) => (
                <button key={s.title} type="button" onClick={() => setCurrent(i)} aria-label={`Go to step ${i + 1}: ${s.title}`} aria-current={i === current ? 'step' : undefined} className="flex-1 py-1">
                  <div className={`h-1.5 rounded-full ${i <= current ? 'bg-[var(--pq)]' : 'bg-[var(--surface-2)]'}`} />
                </button>
              ))}
            </div>

            <div className="mt-4 min-h-[130px]">
              <h2 id="how-it-works-title" className="text-2xl font-semibold tracking-tight text-[var(--ink)]">{step.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-2)]">{step.description}</p>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
              <button type="button" onClick={() => setCurrent(current - 1)} disabled={current === 0} className="inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-[var(--ink-2)] disabled:opacity-30">
                <ArrowLeft size={16} /> Back
              </button>
              <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:brightness-110">
                {last ? 'Try the live demo' : 'Next'} <ArrowRight size={16} />
              </button>
            </div>

            <p className="mt-4 text-center text-[10px] text-[var(--ink-3)]">Stellar testnet only · Unaudited</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default HowItWorksPopup

import { motion, useReducedMotion } from 'motion/react'
import ScannerIcon from './ScannerIcon'

interface ScannerVisualProps {
  active?: boolean
  progress?: number
}

export default function ScannerVisual({
  active = false,
  progress = 0,
}: ScannerVisualProps) {
  const reduceMotion = useReducedMotion()
  const safeProgress = Math.min(100, Math.max(0, progress))

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]"
    >
      {/* Background grid */}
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
      <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#7655E8]/15 blur-3xl" />

      {/* Scanning beam */}
      {active && !reduceMotion && (
        <motion.div
          className="pointer-events-none absolute inset-x-0 h-px bg-[#8AB4FF]/60"
          style={{
            boxShadow: '0 0 18px 4px rgba(138,180,255,0.25)',
          }}
          animate={{ top: ['0%', '100%'] }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      )}

      <div className="relative flex flex-col items-center px-6 py-10">
        <ScannerIcon />

        <h2 className="mt-6 text-xl font-semibold tracking-tight text-[var(--ink)]">
          Readiness Scanner
        </h2>

        <p className="mt-2 text-center text-sm text-[var(--ink-3)]">
          Post-quantum readiness assessment
        </p>

        <div className="mt-6 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2">
          <motion.span
            className="h-2 w-2 rounded-full bg-[#8AB4FF]"
            animate={
              active && !reduceMotion
                ? { opacity: [1, 0.3, 1] }
                : { opacity: 1 }
            }
            transition={{ duration: 1.4, repeat: Infinity }}
          />

          <span className="text-xs font-medium text-[var(--ink-2)]">
            {active ? 'Assessment in progress' : 'Ready'}
          </span>
        </div>

        {active && (
          <div className="mt-6 w-full max-w-sm">
            <div className="mb-2 flex justify-between text-xs text-[var(--ink-3)]">
              <span>Progress</span>
              <span>{Math.round(safeProgress)}%</span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#7655E8] to-[#8AB4FF]"
                initial={{ width: 0 }}
                animate={{ width: `${safeProgress}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>
        )}
      </div>
    </motion.section>
  )
}
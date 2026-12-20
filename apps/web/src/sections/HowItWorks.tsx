import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react'

type HowItWorksPopupProps = {
  isOpen: boolean
  onClose: () => void
}

const steps = [
  {
    number: '01',
    title: 'Scan your account',
    description:
      'Inspect your Stellar account, signers, thresholds, and authorization setup to understand your current security posture.',
    detail: 'Account analysis',
    icon: ScanSearch,
    color: '#9C93FF',
  },
  {
    number: '02',
    title: 'Audit authorization paths',
    description:
      'Identify authorization paths that could allow an operation without requiring your post-quantum protection.',
    detail: 'Bypass detection',
    icon: ShieldCheck,
    color: '#B7A8FF',
  },
  {
    number: '03',
    title: 'Prepare post-quantum signing',
    description:
      'Plan the addition of ML-DSA-65 alongside your existing Ed25519 signer for a controlled migration.',
    detail: 'Post-quantum setup',
    icon: Fingerprint,
    color: '#9C93FF',
  },
  {
    number: '04',
    title: 'Verify before tightening',
    description:
      'Test the post-quantum signing path with a canary before moving toward stricter authorization rules.',
    detail: 'Canary verification',
    icon: CheckCircle2,
    color: '#B7A8FF',
  },
  {
    number: '05',
    title: 'Tighten with safeguards',
    description:
      'Progress through guarded migration stages with timelocks and lockout protection.',
    detail: 'Guarded migration',
    icon: LockKeyhole,
    color: '#9C93FF',
  },
]

function SecurityVisualization({ step }: { step: number }) {
  const activeStep = steps[step]
  const ActiveIcon = activeStep.icon
  const accent = activeStep.color

  return (
    <div
      className="
        relative flex h-[155px]
        items-center justify-center
        overflow-hidden rounded-xl
        border border-[var(--border)]
        bg-[var(--bg)]
      "
    >
      {/* Technical grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: `
            linear-gradient(${accent}20 1px, transparent 1px),
            linear-gradient(90deg, ${accent}20 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
          maskImage:
            'radial-gradient(ellipse at center, black 10%, transparent 85%)',
        }}
      />

      {/* Ambient glow */}
      <motion.div
        className="
          pointer-events-none absolute
          h-24 w-24 rounded-full blur-[40px]
        "
        style={{ backgroundColor: accent }}
        animate={{
          opacity: [0.12, 0.3, 0.12],
          scale: [0.9, 1.2, 0.9],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Outer orbital ring */}
      <motion.div
        className="
          pointer-events-none absolute
          h-[132px] w-[132px]
          rounded-full border border-dashed
        "
        style={{ borderColor: `${accent}55` }}
        animate={{ rotate: 360 }}
        transition={{
          duration: 35,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      {/* Rotating scanner */}
      <motion.div
        className="
          pointer-events-none absolute
          h-[114px] w-[114px] rounded-full
        "
        style={{
          background: `conic-gradient(
            transparent 0deg,
            transparent 240deg,
            ${accent}10 290deg,
            ${accent}BB 355deg,
            transparent 360deg
          )`,
          maskImage:
            'radial-gradient(circle, transparent 65%, black 68%)',
        }}
        animate={{ rotate: 360 }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      {/* Inner ring */}
      <div
        className="
          pointer-events-none absolute
          h-[90px] w-[90px]
          rounded-full border
        "
        style={{ borderColor: `${accent}40` }}
      />

      {/* Particle orbit */}
      {Array.from({ length: 20 }).map((_, index) => {
        const angle = (index / 20) * Math.PI * 2
        const radius = 57 + (index % 3) * 5

        return (
          <motion.span
            key={index}
            className="
              pointer-events-none absolute rounded-full
            "
            style={{
              width: index % 3 === 0 ? 3 : 2,
              height: index % 3 === 0 ? 3 : 2,
              backgroundColor: accent,
              boxShadow: `0 0 6px ${accent}`,
              left: `calc(50% + ${Math.cos(angle) * radius}px)`,
              top: `calc(50% + ${Math.sin(angle) * radius}px)`,
            }}
            animate={{
              opacity: [0.2, 0.9, 0.2],
            }}
            transition={{
              duration: 2.5 + (index % 3),
              delay: index * 0.1,
              repeat: Infinity,
            }}
          />
        )
      })}

      {/* Central icon */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStep.number}
          initial={{
            opacity: 0,
            scale: 0.8,
            rotate: -10,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 0,
          }}
          exit={{
            opacity: 0,
            scale: 0.8,
            rotate: 10,
          }}
          transition={{ duration: 0.25 }}
          className="
            relative z-10 flex
            h-[60px] w-[60px]
            items-center justify-center
            rounded-xl border
          "
          style={{
            color: accent,
            borderColor: `${accent}65`,
            background: `linear-gradient(
              145deg,
              ${accent}20,
              var(--bg)
            )`,
            boxShadow: `0 0 24px ${accent}25`,
          }}
        >
          <ActiveIcon size={28} strokeWidth={1.5} />
        </motion.div>
      </AnimatePresence>

      {/* System label */}
      <div className="absolute left-4 top-4 flex items-center gap-2">
        <motion.span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accent }}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{
            duration: 2,
            repeat: Infinity,
          }}
        />

        <span
          className="
            font-mono text-[10px]
            uppercase tracking-[0.15em]
            text-[var(--ink-3)]
          "
        >
          Bulwark system
        </span>
      </div>

      <span
        className="
          absolute bottom-3 right-4
          font-mono text-[10px]
          tracking-widest text-[var(--ink-3)]
        "
      >
        BW / {activeStep.number}
      </span>

      {/* Sharp corner brackets */}
      <div
        className="
          pointer-events-none absolute
          left-2 top-2 h-2 w-2
          border-l border-t border-[var(--pq)]/40
        "
      />

      <div
        className="
          pointer-events-none absolute
          bottom-2 right-2 h-2 w-2
          border-b border-r border-[var(--pq)]/40
        "
      />
    </div>
  )
}

function HowItWorksPopup({
  isOpen,
  onClose,
}: HowItWorksPopupProps) {
  const [currentStep, setCurrentStep] = useState(0)

  const activeStep = steps[currentStep]
  const isFirstStep = currentStep === 0
  const isLastStep = currentStep === steps.length - 1

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }

      if (event.key === 'ArrowRight') {
        setCurrentStep((previous) =>
          Math.min(previous + 1, steps.length - 1),
        )
      }

      if (event.key === 'ArrowLeft') {
        setCurrentStep((previous) =>
          Math.max(previous - 1, 0),
        )
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, onClose])

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0)
    }
  }, [isOpen])

  const handleNext = () => {
    if (isLastStep) {
      onClose()
      return
    }

    setCurrentStep((previous) =>
      Math.min(previous + 1, steps.length - 1),
    )
  }

  const handleBack = () => {
    setCurrentStep((previous) =>
      Math.max(previous - 1, 0),
    )
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="
            fixed inset-0 z-[200]
            flex items-center justify-center
            overflow-y-auto bg-black/80
            px-4 py-6 backdrop-blur-md
          "
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onClose()
            }
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-it-works-title"
            className="
              relative my-auto w-full max-w-[520px]
              overflow-hidden rounded-2xl
              border border-[var(--border)]
              bg-[var(--surface)]
              shadow-[0_0_45px_rgba(156,147,255,0.10),0_25px_80px_rgba(0,0,0,0.65)]
            "
            initial={{
              opacity: 0,
              y: 20,
              scale: 0.97,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 12,
              scale: 0.98,
            }}
            transition={{
              duration: 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {/* Purple top accent */}
            <div
              className="
                pointer-events-none absolute
                inset-x-0 top-0 h-[2px]
                bg-gradient-to-r
                from-transparent via-[var(--pq)] to-transparent
              "
            />

            {/* Ambient glow */}
            <div
              className="
                pointer-events-none absolute
                -right-20 -top-20 h-44 w-44
                rounded-full bg-[var(--pq)]/10
                blur-[75px]
              "
            />

            <div className="relative px-6 py-5 sm:px-8 sm:py-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div
                    className="
                      mb-3 inline-flex items-center gap-2
                      rounded-md border border-[var(--pq)]/25
                      bg-[var(--pq)]/10 px-3 py-1.5
                    "
                  >
                    <motion.span
                      className="
                        h-1.5 w-1.5 rounded-full
                        bg-[var(--pq)]
                      "
                      animate={{
                        opacity: [0.4, 1, 0.4],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                      }}
                    />

                    <span
                      className="
                        font-mono text-[10px]
                        font-medium uppercase
                        tracking-[0.16em] text-[var(--pq)]
                      "
                    >
                      Bulwark walkthrough
                    </span>
                  </div>

                  <h2
                    id="how-it-works-title"
                    className="
                      font-[var(--font-display)]
                      text-[28px] font-medium
                      leading-tight tracking-tight
                      text-[var(--ink)]
                    "
                  >
                    How it works
                  </h2>

                  <p
                    className="
                      mt-1.5 text-sm leading-6
                      text-[var(--ink-2)]
                    "
                  >
                    Your journey to post-quantum security.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close walkthrough"
                  className="
                    flex h-9 w-9 shrink-0
                    items-center justify-center
                    rounded-lg border border-[var(--border)]
                    bg-[var(--surface-2)]
                    text-[var(--ink-2)]
                    transition-all duration-200
                    hover:border-[var(--pq)]/50
                    hover:text-[var(--ink)]
                  "
                >
                  <X size={17} />
                </button>
              </div>

              {/* Animated visualization */}
              <div className="mt-5">
                <SecurityVisualization step={currentStep} />
              </div>

              {/* Interactive progress */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className="
                      font-mono text-[10px]
                      uppercase tracking-[0.16em]
                      text-[var(--ink-3)]
                    "
                  >
                    Security workflow
                  </span>

                  <span
                    className="
                      font-mono text-xs
                      text-[var(--ink-2)]
                    "
                  >
                    {activeStep.number}
                    <span className="mx-1.5 text-[var(--ink-3)]">
                      /
                    </span>
                    05
                  </span>
                </div>

                <div className="flex gap-2">
                  {steps.map((step, index) => (
                    <button
                      key={step.number}
                      type="button"
                      onClick={() => setCurrentStep(index)}
                      aria-label={`Go to step ${index + 1}: ${step.title}`}
                      aria-current={
                        currentStep === index ? 'step' : undefined
                      }
                      className="group flex-1 py-1"
                    >
                      <div
                        className="
                          h-1.5 overflow-hidden rounded-full
                          bg-[var(--surface-2)]
                          transition-colors
                          group-hover:bg-[var(--border)]
                        "
                      >
                        <motion.div
                          className="
                            h-full rounded-full
                            bg-gradient-to-r
                            from-[#7655E8] to-[var(--pq)]
                          "
                          initial={false}
                          animate={{
                            width:
                              index <= currentStep ? '100%' : '0%',
                          }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active step */}
              <div className="mt-4 min-h-[145px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep.number}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p
                      className="
                        mb-1.5 font-mono text-[10px]
                        font-medium tracking-[0.18em]
                      "
                      style={{ color: activeStep.color }}
                    >
                      STEP {activeStep.number}
                    </p>

                    <h3
                      className="
                        font-[var(--font-display)]
                        text-[23px] font-medium
                        leading-tight tracking-tight
                        text-[var(--ink)]
                      "
                    >
                      {activeStep.title}
                    </h3>

                    <p
                      className="
                        mt-2 text-sm leading-6
                        text-[var(--ink-2)]
                      "
                    >
                      {activeStep.description}
                    </p>

                    <div
                      className="
                        mt-3 inline-flex items-center gap-2
                        rounded-md border border-[var(--border)]
                        bg-[var(--surface-2)] px-3 py-1.5
                      "
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: activeStep.color,
                        }}
                      />

                      <span
                        className="
                          text-xs font-medium
                          text-[var(--ink-2)]
                        "
                      >
                        {activeStep.detail}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Navigation */}
              <div
                className="
                  mt-5 flex items-center justify-between
                  gap-4 border-t border-[var(--border)] pt-4
                "
              >
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={isFirstStep}
                  className="
                    inline-flex items-center gap-2
                    rounded-lg px-3 py-2.5
                    text-sm font-medium text-[var(--ink-2)]
                    transition-all duration-200
                    hover:bg-[var(--surface-2)]
                    hover:text-[var(--ink)]
                    disabled:pointer-events-none
                    disabled:opacity-30
                  "
                >
                  <ArrowLeft size={16} />
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="
                    group inline-flex items-center
                    justify-center gap-2 rounded-lg
                    bg-[var(--accent)]
                    px-5 py-2.5
                    text-sm font-semibold
                    text-[var(--accent-ink)]
                    shadow-[0_0_18px_rgba(156,147,255,0.20)]
                    transition-all duration-200
                    hover:brightness-110
                    hover:shadow-[0_0_24px_rgba(156,147,255,0.35)]
                    active:scale-[0.98]
                  "
                >
                  {isLastStep ? 'Get started' : 'Next step'}

                  <ArrowRight
                    size={16}
                    className="
                      transition-transform duration-200
                      group-hover:translate-x-1
                    "
                  />
                </button>
              </div>

              {/* Disclaimer */}
              <p
                className="
                  mt-4 text-center text-[10px]
                  leading-4 text-[var(--ink-3)]
                "
              >
                Testnet-focused · Unaudited · Under development
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default HowItWorksPopup
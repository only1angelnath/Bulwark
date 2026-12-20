
import { useRef } from 'react'
import {
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react'

import {
  Fingerprint,
  GitBranch,
  ShieldAlert,
  ArrowUpRight,
  LockKeyhole,
} from 'lucide-react'

const problems = [
  {
    number: '01',
    title: 'Classical cryptography',
    description:
      'Stellar accounts commonly use Ed25519 signatures. A sufficiently capable quantum computer could undermine the security assumptions behind them.',
    icon: Fingerprint,
    tag: 'KEY VULNERABILITY',
  },
  {
    number: '02',
    title: 'Incomplete protection',
    description:
      'Adding a post-quantum signer alone does not guarantee protection. Authorization rules and alternative signing paths matter too.',
    icon: GitBranch,
    tag: 'AUTHORIZATION GAPS',
  },
  {
    number: '03',
    title: 'Risky transitions',
    description:
      'Changing signers and thresholds introduces recovery and access risks. Migration needs to be tested before it is trusted.',
    icon: ShieldAlert,
    tag: 'MIGRATION RISK',
  },
]

const ease = [0.2, 0.7, 0.2, 1] as const

function Problem() {
  const sectionRef = useRef<HTMLElement>(null)

  const isInView = useInView(sectionRef, {
    once: true,
    amount: 0.2,
  })

  const reduceMotion = useReducedMotion()

  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 18 },
    animate: isInView
      ? { opacity: 1, y: 0 }
      : {},
    transition: {
      duration: 0.65,
      delay: reduceMotion ? 0 : delay,
      ease,
    },
  })

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="relative overflow-hidden py-20 sm:py-24 lg:py-28"
    >
      {/* Subtle background atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 top-1/3 h-[420px] w-[420px] rounded-full bg-[#7655E8]/[0.07] blur-[130px]"
      />

      <div className="relative z-10 mx-auto max-w-[1120px] px-5 sm:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">

          {/* Left: Main message */}
          <div className="lg:sticky lg:top-32">
            <motion.div
              {...reveal()}
              className="mb-6 inline-flex items-center gap-2.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#9A83FF] shadow-[0_0_12px_#9A83FF]" />

              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B69AFF]">
                The problem
              </span>
            </motion.div>

            <motion.h2
              {...reveal(0.08)}
              className="max-w-[520px] font-['Fraunces',Georgia,serif] text-[clamp(2.6rem,5vw,4.5rem)] font-medium leading-[1.06] tracking-[-0.045em] text-[#F8FAFC]"
            >
              A stronger key
              <br />
              isn't the
              <br />
              <span className="text-[#B69AFF]">
                whole answer.
              </span>
            </motion.h2>

            <motion.p
              {...reveal(0.16)}
              className="mt-6 max-w-[410px] text-[14px] leading-[1.9] text-[#A1A1B5] sm:text-[15px]"
            >
              Post-quantum readiness is not just about
              introducing a new signature scheme. The
              surrounding authorization system must
              hold up as well.
            </motion.p>

            {/* Small technical callout */}
            <motion.div
              {...reveal(0.24)}
              className="mt-9 flex max-w-[390px] items-start gap-3.5 border-l-2 border-[#7655E8] py-1 pl-4"
            >
              <LockKeyhole
                size={17}
                strokeWidth={1.6}
                className="mt-0.5 shrink-0 text-[#B69AFF]"
              />

              <div>
                <p className="text-[11px] font-semibold text-[#E2D8FF]">
                  Security is a system property.
                </p>

                <p className="mt-1 text-[11px] leading-[1.7] text-[#858597]">
                  Every relevant authorization path needs
                  to be considered, not just the key itself.
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right: Three security challenges */}
          <div className="relative">

            {/* Vertical timeline */}
            <div
              aria-hidden="true"
              className="absolute bottom-8 left-[21px] top-8 w-px bg-gradient-to-b from-[#7655E8]/60 via-[#7655E8]/25 to-transparent"
            />

            <div className="space-y-3">
              {problems.map((problem, index) => {
                const Icon = problem.icon

                return (
                  <motion.article
                    key={problem.number}
                    {...reveal(0.12 + index * 0.12)}
                    className="group relative rounded-2xl border border-white/[0.07] bg-[#151922]/85 p-5 transition-all duration-300 hover:border-[#9A83FF]/30 hover:bg-[#191D28] sm:p-6"
                  >
                    <div className="flex items-start gap-4 sm:gap-5">

                      {/* Original Lucide icon with drawing animation */}
                      <div className="relative z-10 flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#9A83FF]/20 bg-[#7655E8]/[0.10] text-[#B69AFF] transition-all duration-300 group-hover:border-[#9A83FF]/40 group-hover:bg-[#7655E8]/[0.17]">
                        <Icon
                          size={19}
                          strokeWidth={1.6}
                          className="problem-draw-icon"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] tracking-[0.15em] text-[#777B89]">
                            {problem.number}
                          </span>

                          <span className="text-[9px] font-semibold tracking-[0.14em] text-[#9A83FF]">
                            {problem.tag}
                          </span>
                        </div>

                        <h3 className="text-[16px] font-semibold tracking-[-0.025em] text-[#F1F1F6] sm:text-[17px]">
                          {problem.title}
                        </h3>

                        <p className="mt-2 max-w-[480px] text-[12px] leading-[1.85] text-[#9899A9] sm:text-[13px]">
                          {problem.description}
                        </p>
                      </div>

                      <ArrowUpRight
                        size={16}
                        className="mt-1 hidden shrink-0 text-[#656879] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B69AFF] sm:block"
                      />
                    </div>
                  </motion.article>
                )
              })}
            </div>

            {/* Transition to the solution */}
            <motion.div
              {...reveal(0.58)}
              className="mt-5 flex items-center gap-3 rounded-xl border border-[#9A83FF]/15 bg-[#7655E8]/[0.055] px-5 py-4"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7655E8]/15 text-[#B69AFF]">
                <ShieldAlert size={16} strokeWidth={1.7} />
              </div>

              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#E2D8FF]">
                  So how do you prove it works?
                </p>

                <p className="mt-1 text-[11px] text-[#9292A4]">
                  Test the protection before trusting the transition.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Problem

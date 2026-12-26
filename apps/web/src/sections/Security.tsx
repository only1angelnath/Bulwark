import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react'

import {
  Fingerprint,
  LockKeyhole,
  ShieldCheck,
  Wallet,
} from 'lucide-react'

import ParticleWave from '../components/ParticleWave'

// ==========================================
// SECURITY DATA
// ==========================================

const securityLayers = [
  {
    number: '01',
    title: 'Signer protection',
    description:
      'Understand which signers protect your Stellar account and where post-quantum protection is still missing.',
    label: 'Signer analysis',
    icon: Fingerprint,
  },
  {
    number: '02',
    title: 'Authorization integrity',
    description:
      'Identify authorization paths that could bypass post-quantum requirements.',
    label: 'Bypass detection',
    icon: ShieldCheck,
  },
]

const capabilities = [
  {
    title: 'Inspect account security',
    description:
      'Examine signers, thresholds, and authorization settings.',
  },
  {
    title: 'Identify protection gaps',
    description:
      'Find authorization paths that may bypass post-quantum requirements.',
  },
  {
    title: 'Prepare a safer transition',
    description:
      'Plan staged changes with safeguards against account lockout.',
  },
]

// ==========================================
// TYPEWRITER HEADING
// ==========================================

type TypewriterProps = {
  active: boolean
  reducedMotion: boolean | null
}

function Typewriter({
  active,
  reducedMotion,
}: TypewriterProps) {
  const heading = 'Protection you can verify.'

  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!active || reducedMotion) return

    let interval: ReturnType<typeof setInterval> | undefined

    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        setCount((current) => {
          if (current >= heading.length) {
            if (interval) clearInterval(interval)
            return current
          }

          return current + 1
        })
      }, 45)
    }, 200)

    return () => {
      clearTimeout(timeout)

      if (interval) {
        clearInterval(interval)
      }
    }
  }, [active, reducedMotion, heading])

  const visibleCount = reducedMotion
    ? heading.length
    : count

  const normalText = heading.slice(
    0,
    Math.min(visibleCount, 18),
  )

  const accentText = heading.slice(
    18,
    visibleCount,
  )

  return (
    <h2
      aria-label={heading}
      className="font-serif text-3xl font-medium tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl"
    >
      <span aria-hidden="true">
        {normalText}

        <span className="text-[var(--pq)]">
          {accentText}
        </span>

        {!reducedMotion &&
          active &&
          visibleCount < heading.length && (
            <motion.span
              animate={{
                opacity: [1, 0, 1],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
              }}
              className="ml-1 inline-block h-[0.8em] w-[2px] bg-[var(--pq)]"
            />
          )}
      </span>
    </h2>
  )
}

// ==========================================
// DRAWING ICON
// ==========================================

type DrawIconProps = {
  icon: typeof Wallet
  active: boolean
  delay: number
  reducedMotion: boolean | null
}

function DrawIcon({
  icon: Icon,
  active,
  delay,
  reducedMotion,
}: DrawIconProps) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.85,
      }}
      animate={
        active
          ? {
              opacity: 1,
              scale: 1,
            }
          : {
              opacity: 0,
              scale: 0.85,
            }
      }
      transition={{
        duration: reducedMotion ? 0 : 0.35,
        delay: reducedMotion ? 0 : delay,
      }}
      className="relative inline-flex items-center justify-center"
    >
      {/* Soft purple glow */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{
          opacity: active ? 1 : 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
          delay: reducedMotion ? 0 : delay + 0.4,
        }}
        className="pointer-events-none absolute inset-0 rounded-full bg-[var(--pq)]/20 blur-xl"
      />

      <Icon
        size={36}
        strokeWidth={1.4}
        aria-hidden="true"
        className={`relative text-[var(--pq)] drop-shadow-[0_0_12px_rgba(154,131,255,0.5)] ${
          active && !reducedMotion
            ? 'bulwark-draw-icon'
            : ''
        }`}
        style={{
          animationDelay: `${delay}s`,
        }}
      />
    </motion.div>
  )
}

// ==========================================
// DRAWING TREE CONNECTION
// ==========================================

type TreeConnectionProps = {
  paths: string[]
  active: boolean
  delay: number
  reducedMotion: boolean | null
}

function TreeConnection({
  paths,
  active,
  delay,
  reducedMotion,
}: TreeConnectionProps) {
  return (
    <svg
      viewBox="0 0 600 70"
      preserveAspectRatio="none"
      className="pointer-events-none block h-[70px] w-full overflow-visible"
      fill="none"
      aria-hidden="true"
    >
      {paths.map((path, index) => (
        <g key={path}>
          {/* Soft glowing line */}
          <motion.path
            d={path}
            stroke="var(--pq)"
            strokeWidth="5"
            strokeOpacity="0.15"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{
              pathLength: 0,
              opacity: 0,
            }}
            animate={{
              pathLength: active ? 1 : 0,
              opacity: active ? 1 : 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.9,
              delay: reducedMotion ? 0 : delay,
              ease: 'easeInOut',
            }}
          />

          {/* Main drawing line */}
          <motion.path
            d={path}
            stroke="var(--pq)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{
              pathLength: 0,
              opacity: 0,
            }}
            animate={{
              pathLength: active ? 1 : 0,
              opacity: active ? 1 : 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.9,
              delay: reducedMotion ? 0 : delay,
              ease: 'easeInOut',
            }}
          />

          {/* Energy travelling through the line */}
          {active && !reducedMotion && (
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                delay: delay + 0.9,
                duration: 0.4,
              }}
            >
              <path
                d={path}
                stroke="#E2D8FF"
                strokeWidth="2"
                strokeDasharray="4 18"
                className="bulwark-security-flow"
              />

              <circle
                r="3"
                fill="#E2D8FF"
              >
                <animateMotion
                  dur="3s"
                  begin={`${delay + 1 + index * 0.4}s`}
                  repeatCount="indefinite"
                  path={path}
                />
              </circle>
            </motion.g>
          )}
        </g>
      ))}
    </svg>
  )
}

// ==========================================
// SECURITY SECTION
// ==========================================

function Security() {
  const sectionRef = useRef<HTMLElement>(null)
  const treeRef = useRef<HTMLDivElement>(null)

  const reduceMotion = useReducedMotion()

  const sectionVisible = useInView(sectionRef, {
    once: true,
    amount: 0.15,
  })

  const treeVisible = useInView(treeRef, {
    once: true,
    amount: 0.25,
  })

  const showSection =
    sectionVisible || Boolean(reduceMotion)

  const showTree =
    treeVisible || Boolean(reduceMotion)

  return (
    <section
      ref={sectionRef}
      id="security"
      className="relative isolate scroll-mt-20 overflow-hidden bg-[var(--bg)] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
    >
      {/* ======================================
          BACKGROUND
      ====================================== */}

      <div
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background: `
            linear-gradient(
              145deg,
              var(--bg) 0%,
              color-mix(
                in srgb,
                var(--bg) 94%,
                var(--pq) 6%
              ) 50%,
              var(--bg) 100%
            )
          `,
        }}
      />

      {/* Purple ambient glow */}
      <div
        className="pointer-events-none absolute -right-24 top-1/4 -z-10 h-[450px] w-[500px] rounded-full blur-[120px]"
        style={{
          background: 'rgba(118, 85, 232, 0.12)',
        }}
      />

      {/* Flowing particle waves */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <ParticleWave />

        {/* Readability overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              linear-gradient(
                to bottom,
                color-mix(
                  in srgb,
                  var(--bg) 95%,
                  transparent
                ) 0%,
                color-mix(
                  in srgb,
                  var(--bg) 75%,
                  transparent
                ) 25%,
                color-mix(
                  in srgb,
                  var(--bg) 40%,
                  transparent
                ) 60%,
                color-mix(
                  in srgb,
                  var(--bg) 15%,
                  transparent
                ) 100%
              )
            `,
          }}
        />
      </div>

      {/* Top border */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 h-px bg-gradient-to-r from-transparent via-[var(--pq)]/50 to-transparent" />

      <div className="relative mx-auto max-w-6xl">

        {/* ======================================
            TYPING SECTION HEADING
        ====================================== */}

        <div className="mb-8 sm:mb-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: showSection ? 1 : 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.4,
            }}
            className="mb-3 flex items-center gap-2"
          >
            <motion.span
              initial={{ width: 0 }}
              animate={{
                width: showSection ? 28 : 0,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.6,
              }}
              className="h-px bg-[var(--pq)]"
            />

            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--pq)]">
              Security
            </span>
          </motion.div>

          <Typewriter
            active={showSection}
            reducedMotion={reduceMotion}
          />

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{
              scaleX: showSection ? 1 : 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
              delay: reduceMotion ? 0 : 0.5,
            }}
            className="mt-5 h-px w-full origin-left bg-gradient-to-r from-[var(--pq)]/50 via-[var(--pq)]/20 to-transparent"
          />
        </div>

        <div className="grid items-center gap-12 xl:grid-cols-[0.85fr_1.15fr] xl:gap-14">

          {/* ======================================
              LEFT CONTENT
          ====================================== */}

          <motion.div
            initial={{
              opacity: 0,
              x: reduceMotion ? 0 : -16,
            }}
            animate={{
              opacity: showSection ? 1 : 0,
              x: showSection || reduceMotion ? 0 : -16,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.6,
              delay: reduceMotion ? 0 : 0.5,
            }}
          >
            <p className="max-w-md text-base leading-7 text-[var(--ink-2)] sm:text-lg sm:leading-8">
              Understand your account, inspect its authorization
              paths, and prepare a safer transition to
              post-quantum protection.
            </p>

            <div className="mt-7 space-y-5">
              {capabilities.map((item, index) => (
                <motion.div
                  key={item.title}
                  initial={{
                    opacity: 0,
                    x: reduceMotion ? 0 : -10,
                  }}
                  animate={{
                    opacity: showSection ? 1 : 0,
                    x: showSection || reduceMotion ? 0 : -10,
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion
                      ? 0
                      : 0.7 + index * 0.15,
                  }}
                  className="flex items-start gap-4"
                >
                  <ShieldCheck
                    size={20}
                    strokeWidth={1.6}
                    className="mt-1 shrink-0 text-[var(--pq)]"
                  />

                  <div>
                    <h3 className="text-base font-medium text-[var(--ink)]">
                      {item.title}
                    </h3>

                    <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--ink-2)]">
                      {item.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* ======================================
              ANIMATED SECURITY TREE
          ====================================== */}

          <div
            ref={treeRef}
            className="relative mx-auto w-full max-w-[600px]"
          >
            {/* Ambient tree glow */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `
                  radial-gradient(
                    ellipse at center,
                    rgba(118, 85, 232, 0.15),
                    transparent 70%
                  )
                `,
              }}
            />

            <div className="relative">

              {/* ======================================
                  ROOT NODE
              ====================================== */}

              <div className="flex flex-col items-center justify-center text-center">
                <DrawIcon
                  icon={Wallet}
                  active={showTree}
                  delay={0.1}
                  reducedMotion={reduceMotion}
                />

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: showTree ? 1 : 0,
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : 0.4,
                  }}
                >
                  <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--pq)]">
                    Account
                  </span>

                  <h3 className="mt-1 font-serif text-xl text-[var(--ink)]">
                    Stellar account
                  </h3>
                </motion.div>
              </div>

              {/* ======================================
                  FIRST BRANCHES
              ====================================== */}

              <TreeConnection
                paths={[
                  'M300 0 V30 H150 V70',
                  'M300 0 V30 H450 V70',
                ]}
                active={showTree}
                delay={0.7}
                reducedMotion={reduceMotion}
              />

              {/* ======================================
                  MIDDLE NODES
              ====================================== */}

              <div className="grid grid-cols-1 items-start gap-8 sm:grid-cols-2 sm:gap-6">
                {securityLayers.map((item, index) => (
                  <div
                    key={item.number}
                    className="flex flex-col items-center px-1 text-center sm:px-3"
                  >
                    <DrawIcon
                      icon={item.icon}
                      active={showTree}
                      delay={1.6 + index * 0.15}
                      reducedMotion={reduceMotion}
                    />

                    <motion.div
                      initial={{
                        opacity: 0,
                        y: reduceMotion ? 0 : 8,
                      }}
                      animate={{
                        opacity: showTree ? 1 : 0,
                        y: showTree || reduceMotion ? 0 : 8,
                      }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.5,
                        delay: reduceMotion
                          ? 0
                          : 1.9 + index * 0.15,
                      }}
                    >
                      <span className="mt-3 block font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--pq)] sm:text-[10px]">
                        {item.label}
                      </span>

                      <h3 className="mt-2 font-serif text-lg font-medium leading-tight text-[var(--ink)] sm:text-xl">
                        {item.title}
                      </h3>

                   <p className="mt-2 max-w-[280px] text-[13px] leading-6 text-[var(--ink-2)] sm:text-sm">
                        {item.description}
                      </p>
                    </motion.div>
                  </div>
                ))}
              </div>

              {/* ======================================
                  CONNECT TO FINAL NODE
              ====================================== */}

              <TreeConnection
                paths={[
                  'M150 0 V35 H300 V70',
                  'M450 0 V35 H300 V70',
                ]}
                active={showTree}
                delay={2.5}
                reducedMotion={reduceMotion}
              />

              {/* ======================================
                  FINAL NODE
              ====================================== */}

              <div className="flex flex-col items-center justify-center text-center">
                <DrawIcon
                  icon={LockKeyhole}
                  active={showTree}
                  delay={3.4}
                  reducedMotion={reduceMotion}
                />

                <motion.div
                  initial={{
                    opacity: 0,
                    y: reduceMotion ? 0 : 10,
                  }}
                  animate={{
                    opacity: showTree ? 1 : 0,
                    y: showTree || reduceMotion ? 0 : 10,
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.5,
                    delay: reduceMotion ? 0 : 3.7,
                  }}
                >
                  <span className="mt-3 block font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--pq)]">
                    Guided migration
                  </span>

                  <h3 className="mt-1 font-serif text-xl font-medium text-[var(--ink)]">
                    Lockout safeguards
                  </h3>

                  <p className="mt-2 max-w-[280px] text-xs leading-5 text-[var(--ink-2)]">
                    Prepare staged account changes with verification
                    designed to reduce the risk of losing access.
                  </p>
                </motion.div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Bottom border */}
      <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-gradient-to-r from-transparent via-[var(--pq)]/30 to-transparent" />

      {/* ======================================
          ANIMATION STYLES
      ====================================== */}

      <style>{`
        .bulwark-security-flow {
          animation: bulwarkSecurityFlow 2.5s linear infinite;
        }

        @keyframes bulwarkSecurityFlow {
          to {
            stroke-dashoffset: -44;
          }
        }

        .bulwark-draw-icon {
          overflow: visible;
        }

        .bulwark-draw-icon path,
        .bulwark-draw-icon line,
        .bulwark-draw-icon circle,
        .bulwark-draw-icon rect,
        .bulwark-draw-icon polyline,
        .bulwark-draw-icon polygon {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation-name: bulwarkDrawIcon;
          animation-duration: 1s;
          animation-timing-function: ease-in-out;
          animation-fill-mode: forwards;
          animation-delay: inherit;
        }

        @keyframes bulwarkDrawIcon {
          from {
            stroke-dashoffset: 100;
          }

          to {
            stroke-dashoffset: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .bulwark-security-flow {
            animation: none;
          }

          .bulwark-draw-icon path,
          .bulwark-draw-icon line,
          .bulwark-draw-icon circle,
          .bulwark-draw-icon rect,
          .bulwark-draw-icon polyline,
          .bulwark-draw-icon polygon {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>
    </section>
  )
}

export default Security
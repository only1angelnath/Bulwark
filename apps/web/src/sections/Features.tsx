import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react'

import {
  Fingerprint,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
  ShieldAlert,
  ArrowDown,
} from 'lucide-react'

const features = [
  {
    number: '01',
    title: 'Account Scanner',
    label: 'Account analysis',
    description:
      'Understand your Stellar account configuration and get a clear overview of its readiness.',
    icon: ScanSearch,
    visualIcon: Fingerprint,
    tags: ['Account overview', 'Readiness report'],
  },
  {
    number: '02',
    title: 'Bypass Auditor',
    label: 'Protection review',
    description:
      'Review your protection configuration and understand whether your intended safeguards are in place.',
    icon: ShieldAlert,
    visualIcon: ShieldCheck,
    tags: ['Protection review', 'Audit results'],
  },
  {
    number: '03',
    title: 'Guard Vault',
    label: 'Vault management',
    description:
      'Manage your vault with a clear view of its configuration and recovery readiness.',
    icon: LockKeyhole,
    visualIcon: LockKeyhole,
    tags: ['Vault overview', 'Recovery readiness'],
  },
]

const AUTO_SLIDE_DURATION = 4000

// ==========================================
// TYPEWRITER HEADING
// ==========================================

type TypewriterProps = {
  text: string
  speed?: number
  delay?: number
  reducedMotion?: boolean | null
}

function Typewriter({
  text,
  speed = 35,
  delay = 150,
  reducedMotion,
}: TypewriterProps) {
  const [displayedText, setDisplayedText] = useState(
    reducedMotion ? text : '',
  )

  const [finished, setFinished] = useState(
    Boolean(reducedMotion),
  )

  useEffect(() => {
    if (reducedMotion) {
      setDisplayedText(text)
      setFinished(true)
      return
    }

    setDisplayedText('')
    setFinished(false)

    let character = 0
    let interval: ReturnType<typeof setInterval> | undefined

    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        character += 1

        setDisplayedText(text.slice(0, character))

        if (character >= text.length) {
          clearInterval(interval)
          setFinished(true)
        }
      }, speed)
    }, delay)

    return () => {
      clearTimeout(timeout)

      if (interval) {
        clearInterval(interval)
      }
    }
  }, [text, speed, delay, reducedMotion])

  return (
    <span className="relative inline-block">
      {/* Preserve heading dimensions */}
      <span aria-hidden="true" className="invisible">
        {text}
      </span>

      <span
        aria-hidden="true"
        className="absolute inset-0"
      >
        {displayedText}

        {!finished && (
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

      <span className="sr-only">{text}</span>
    </span>
  )
}

// ==========================================
// DRAWING ICON
// ==========================================

type DrawingIconProps = {
  icon: typeof Fingerprint
  reducedMotion?: boolean | null
}

function DrawingIcon({
  icon: Icon,
  reducedMotion,
}: DrawingIconProps) {
  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              scale: 0.9,
            }
      }
      animate={{
        opacity: 1,
        scale: 1,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
      }}
      className="relative z-10 text-[var(--pq)]"
      style={{
        filter: 'drop-shadow(0 0 20px color-mix(in srgb, var(--pq) 60%, transparent))',
      }}
    >
      <Icon
        className="drawing-icon h-12 w-12 sm:h-16 sm:w-16 lg:h-20 lg:w-20"
        strokeWidth={1.2}
        aria-hidden="true"
      />

      <style>{`
        .drawing-icon path,
        .drawing-icon circle,
        .drawing-icon rect,
        .drawing-icon line,
        .drawing-icon polyline,
        .drawing-icon polygon {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: draw-icon 1.5s ease-in-out forwards;
        }

        @keyframes draw-icon {
          from {
            stroke-dashoffset: 100;
          }

          to {
            stroke-dashoffset: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .drawing-icon * {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>
    </motion.div>
  )
}

// ==========================================
// FEATURES SECTION
// ==========================================

function Features() {
  const sectionRef = useRef<HTMLElement>(null)

  const [activeFeature, setActiveFeature] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const [isScrolling, setIsScrolling] = useState(false)

  const scrollTimeout = useRef<
    ReturnType<typeof setTimeout> | null
  >(null)

  const reduceMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 80px', 'end end'],
  })

  // Detect when the section enters the viewport.
  useEffect(() => {
    const section = sectionRef.current

    if (!section) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
      },
      {
        threshold: 0.2,
      },
    )

    observer.observe(section)

    return () => observer.disconnect()
  }, [])

  // Scroll-driven feature switching.
  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (!isVisible || reduceMotion) return

    const next = Math.min(
      features.length - 1,
      Math.max(0, Math.floor(progress * features.length)),
    )

    setActiveFeature(next)
    setIsScrolling(true)

    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current)
    }

    scrollTimeout.current = setTimeout(() => {
      setIsScrolling(false)
    }, 1200)
  })

  // Automatically switch features.
  useEffect(() => {
    if (!isVisible || isScrolling || reduceMotion) return

    const interval = setInterval(() => {
      setActiveFeature(
        (current) => (current + 1) % features.length,
      )
    }, AUTO_SLIDE_DURATION)

    return () => clearInterval(interval)
  }, [isVisible, isScrolling, reduceMotion, activeFeature])

  // Clean up pending scroll timeout.
  useEffect(() => {
    return () => {
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current)
      }
    }
  }, [])

  const feature = features[activeFeature]
  const VisualIcon = feature.visualIcon

  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative scroll-mt-20"
      style={{
        height: 'calc(100svh + 100svh)',
      }}
    >
      <div className="sticky top-20 px-5 pt-4 pb-8 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-6xl">

          {/* Section heading */}
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <motion.span
                  initial={{ width: 0 }}
                  animate={{
                    width: isVisible ? 28 : 0,
                  }}
                  transition={{ duration: 0.6 }}
                  className="h-px bg-[var(--pq)]"
                />

                <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--pq)]">
                  Platform
                </span>
              </div>

              <h2 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl">
                {isVisible && (
                  <Typewriter
                    text="Three tools. One platform."
                    speed={45}
                    delay={200}
                    reducedMotion={reduceMotion}
                  />
                )}
              </h2>
            </div>

            <div className="hidden items-center gap-2 pb-1 text-[var(--ink-3)] md:flex">
              <ArrowDown size={15} />

              <span className="text-xs">
                Scroll to explore
              </span>
            </div>
          </div>

          {/* Section separator */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{
              scaleX: isVisible ? 1 : 0,
            }}
            transition={{
              duration: 0.8,
              ease: 'easeOut',
            }}
            className="h-px w-full origin-left bg-gradient-to-r from-[var(--pq)]/50 via-[var(--pq)]/20 to-transparent"
          />

          {/* Feature navigation */}
          <div className="mt-5 grid grid-cols-3 gap-4 sm:gap-8">
            {features.map((item, index) => {
              const Icon = item.icon
              const isActive = index === activeFeature

              return (
                <button
                  key={item.number}
                  type="button"
                  onClick={() => setActiveFeature(index)}
                  aria-pressed={isActive}
                  className="relative cursor-pointer pb-4 text-left"
                >
                  {/* Progress indicator */}
                  <div className="mb-3 h-[2px] overflow-hidden bg-[var(--pq)]/20">
                    {isActive && (
                      <motion.div
                        key={`progress-${feature.number}-${isScrolling}`}
                        initial={{ width: '0%' }}
                        animate={{
                          width: '100%',
                        }}
                        transition={{
                          duration:
                            isScrolling || reduceMotion
                              ? 0
                              : AUTO_SLIDE_DURATION / 1000,
                          ease: 'linear',
                        }}
                        className="h-full bg-[var(--pq)]"
                      />
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-2.5 transition-colors duration-300 ${
                      isActive
                        ? 'text-[var(--pq)]'
                        : 'text-[var(--ink-3)] hover:text-[var(--pq)]'
                    }`}
                  >
                    <Icon
                      size={18}
                      strokeWidth={1.6}
                      className="shrink-0"
                    />

                    <span className="hidden text-sm font-medium sm:block">
                      {item.title}
                    </span>

                    <span className="font-[family-name:var(--font-mono)] text-xs sm:hidden">
                      {item.number}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Feature content */}
          <div className="relative min-h-[350px] sm:min-h-[370px] lg:min-h-[390px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={feature.number}
                initial={{
                  opacity: 0,
                  y: reduceMotion ? 0 : 14,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: reduceMotion ? 0 : -10,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.25,
                }}
                className="grid items-center gap-4 pt-4 lg:grid-cols-[1fr_0.9fr] lg:gap-12"
              >
                {/* Left content */}
                <div className="relative">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="font-[family-name:var(--font-mono)] text-xs tracking-[0.2em] text-[var(--pq)]">
                      {feature.number} / 03
                    </span>

                    <motion.span
                      initial={{ width: 0 }}
                      animate={{ width: 40 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.5,
                      }}
                      className="h-px bg-[var(--pq)]/50"
                    />

                    <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
                      {feature.label}
                    </span>
                  </div>

                  {/* Typing feature title */}
                  <h3 className="font-[family-name:var(--font-display)] text-4xl font-medium tracking-tight text-[var(--ink)] sm:text-5xl lg:text-6xl">
                    <Typewriter
                      text={feature.title}
                      speed={45}
                      delay={100}
                      reducedMotion={reduceMotion}
                    />
                  </h3>

                  <motion.p
                    initial={{
                      opacity: 0,
                      y: reduceMotion ? 0 : 8,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.4,
                      delay: reduceMotion ? 0 : 0.3,
                    }}
                    className="mt-4 max-w-lg text-base leading-relaxed text-[var(--ink-2)] sm:text-lg sm:leading-8"
                  >
                    {feature.description}
                  </motion.p>

                  {/* Feature details */}
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                    {feature.tags.map((tag, index) => (
                      <motion.div
                        key={tag}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.3,
                          delay: reduceMotion
                            ? 0
                            : 0.4 + index * 0.15,
                        }}
                        className="flex items-center gap-2 text-sm text-[var(--pq)]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--pq)]" />

                        {tag}
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Animated visualization */}
                <div className="relative flex h-[180px] items-center justify-center sm:h-[220px] lg:h-[300px]">

                  {/* Ambient glow */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, color-mix(in srgb, var(--pq) 22%, transparent), transparent 65%)',
                    }}
                  />

                  {/* Outer orbit */}
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.8,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      rotate: reduceMotion ? 0 : 360,
                    }}
                    transition={{
                      opacity: { duration: 0.5 },
                      scale: { duration: 0.5 },
                      rotate: {
                        duration: 40,
                        repeat: reduceMotion ? 0 : Infinity,
                        ease: 'linear',
                      },
                    }}
                    className="absolute h-36 w-36 rounded-full border border-dashed border-[var(--pq)]/30 sm:h-48 sm:w-48 lg:h-60 lg:w-60"
                  >
                    <span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--pq)] shadow-[0_0_14px_var(--pq)]" />

                    <span className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[var(--pq)]/70" />
                  </motion.div>

                  {/* Middle orbit */}
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.7,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{
                      duration: 0.6,
                      delay: 0.15,
                    }}
                    className="absolute h-28 w-28 rounded-full border border-[var(--pq)]/25 sm:h-40 sm:w-40 lg:h-48 lg:w-48"
                  />

                  {/* Inner orbit */}
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.7,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{
                      duration: 0.6,
                      delay: 0.25,
                    }}
                    className="absolute h-20 w-20 rounded-full border border-[var(--pq)]/20 sm:h-28 sm:w-28 lg:h-36 lg:w-36"
                  />

                  {/* Scanning pulse */}
                  {!reduceMotion && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        scale: 0.7,
                      }}
                      animate={{
                        opacity: [0, 0.45, 0],
                        scale: [0.7, 1, 1.4],
                      }}
                      transition={{
                        duration: 2.5,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                      className="pointer-events-none absolute h-24 w-24 rounded-full border border-[var(--pq)]/40 sm:h-32 sm:w-32"
                    />
                  )}

                  {/* Draw active icon */}
                  <DrawingIcon
                    key={feature.number}
                    icon={VisualIcon}
                    reducedMotion={reduceMotion}
                  />

                </div>
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>
    </section>
  )
}

export default Features
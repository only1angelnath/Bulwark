import { useRef } from 'react'
import {
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react'

const limitations = [
  {
    title: 'Testnet only',
    description:
      'Bulwark runs on Stellar Testnet. Do not use production funds.',
  },
  {
    title: 'Unaudited implementation',
    description:
      'The implementation has not undergone an independent security audit.',
  },
  {
    title: 'Scoped protection',
    description:
      'Protection covers only the authorization paths Bulwark evaluates.',
  },
  {
    title: 'Migration, not replacement',
    description:
      'Bulwark supports migration and verification without replacing Stellar’s underlying cryptography.',
  },
]

const ease = [0.22, 1, 0.36, 1] as const

// ==========================================
// ANIMATED HEXAGON
// ==========================================

function HexNode({
  active,
  delay,
  filled = false,
}: {
  active: boolean
  delay: number
  filled?: boolean
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.svg
      viewBox="0 0 32 32"
      className="relative z-10 h-7 w-7 shrink-0 overflow-visible"
      initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
      animate={
        active
          ? { scale: 1, opacity: 1 }
          : undefined
      }
      transition={{
        duration: 0.45,
        delay: reduceMotion ? 0 : delay,
        ease,
      }}
    >
      {/* Outer pulse */}
      {!reduceMotion && active && (
        <motion.polygon
          points="8,3 24,3 32,16 24,29 8,29 0,16"
          fill="none"
          stroke="#B69AFF"
          strokeWidth="1.5"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{
            duration: 1,
            delay: delay + 0.15,
            ease: 'easeOut',
          }}
          style={{ transformOrigin: 'center' }}
        />
      )}

      {/* Main hexagon */}
      <polygon
        points="8,3 24,3 32,16 24,29 8,29 0,16"
        fill={filled ? '#7655E8' : '#101827'}
        stroke="#B69AFF"
        strokeWidth="1.8"
      />

      {/* Inner node */}
      <circle
        cx="16"
        cy="16"
        r="3"
        fill="#D8CCFF"
      />
    </motion.svg>
  )
}

// ==========================================
// DISCLOSURE RAIL
// ==========================================

function DisclosureRail({
  item,
  index,
  active,
}: {
  item: (typeof limitations)[number]
  index: number
  active: boolean
}) {
  const reduceMotion = useReducedMotion()

  const delay = index * 0.2 + 0.15

  return (
    <motion.li
      className="group relative"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={active ? { opacity: 1 } : undefined}
      transition={{
        duration: 0.5,
        delay: reduceMotion ? 0 : delay,
      }}
      style={{
        marginLeft: `${index * 7}%`,
      }}
    >
      {/* Heading and description */}
      <motion.div
        className="mb-3 pl-1"
        initial={
          reduceMotion
            ? false
            : { y: 12, opacity: 0 }
        }
        animate={
          active
            ? { y: 0, opacity: 1 }
            : undefined
        }
        transition={{
          duration: 0.6,
          delay: reduceMotion ? 0 : delay + 0.15,
          ease,
        }}
      >
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tracking-widest text-[#B69AFF]">
            0{index + 1}
          </span>

          <h3 className="text-lg font-semibold tracking-tight text-[#F8FAFC] sm:text-xl">
            {item.title}
          </h3>
        </div>

        <p className="mt-1.5 max-w-[650px] text-sm leading-relaxed text-[#A1A1B5]">
          {item.description}
        </p>
      </motion.div>

      {/* Animated rail */}
      <div
        aria-hidden="true"
        className="relative flex h-8 items-center"
      >
        {/* Track */}
        <div className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 bg-[#34445C]" />

        {/* Illuminated rail */}
        <motion.div
          className="absolute inset-x-3 top-1/2 h-[2px] origin-left -translate-y-1/2 bg-gradient-to-r from-[#7655E8] via-[#9A83FF] to-[#D8CCFF] shadow-[0_0_12px_#9A83FF]"
          initial={
            reduceMotion
              ? false
              : { scaleX: 0 }
          }
          animate={
            active
              ? { scaleX: 1 }
              : undefined
          }
          transition={{
            duration: reduceMotion ? 0 : 1.1,
            delay: reduceMotion ? 0 : delay + 0.2,
            ease,
          }}
        />

        {/* Traveling energy pulse */}
        {!reduceMotion && active && (
          <motion.div
            className="pointer-events-none absolute inset-x-4 top-1/2 h-[3px] -translate-y-1/2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: delay + 1.2 }}
          >
            <motion.div
              className="absolute inset-0 origin-left"
              animate={{
                x: ['0%', '100%'],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2.8,
                delay: delay + 1.3,
                repeat: Infinity,
                repeatDelay: 2,
                ease: 'linear',
              }}
            >
              <div className="h-full w-12 rounded-full bg-[#E2D8FF] shadow-[0_0_16px_4px_#9A83FF]" />
            </motion.div>
          </motion.div>
        )}

        {/* Start node */}
        <HexNode
          active={active}
          delay={delay}
        />

        {/* End node */}
        <div className="absolute right-0">
          <HexNode
            active={active}
            delay={delay + 1.1}
            filled
          />
        </div>
      </div>
    </motion.li>
  )
}

// ==========================================
// LIMITATIONS SECTION
// ==========================================

function Limitations() {
  const sectionRef = useRef<HTMLElement>(null)

  const isInView = useInView(sectionRef, {
    once: true,
    amount: 0.15,
  })

  const reduceMotion = useReducedMotion()

  return (
    <section
      id="limitations"
      ref={sectionRef}
      className="relative isolate overflow-hidden py-16 sm:py-20"
    >
      {/* Subtle ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-1/3 -z-10 h-[350px] w-[450px] rounded-full bg-[#7655E8]/[0.08] blur-[120px]"
      />

      <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
        {/* Section heading */}
        <motion.header
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={
            isInView
              ? { opacity: 1, y: 0 }
              : undefined
          }
          transition={{
            duration: 0.7,
            ease,
          }}
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-8 bg-[#9A83FF]" />

            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#B69AFF]">
              Limitations
            </span>
          </div>

          <h2 className="font-['Fraunces',Georgia,serif] text-[clamp(2.3rem,4.5vw,3.8rem)] font-medium leading-[1.08] tracking-[-0.045em] text-[#F8FAFC]">
            Security has{' '}
            <span className="text-[#B69AFF]">
              boundaries.
            </span>
          </h2>

          <p className="mt-4 max-w-[600px] text-[15px] leading-relaxed text-[#A1A1B5]">
            Transparency is part of the design.
            Understand the current scope and limitations
            of Bulwark.
          </p>
        </motion.header>

        {/* Staggered animated rails */}
        <ol className="mt-10 space-y-5 sm:mt-12 sm:space-y-6">
          {limitations.map((item, index) => (
            <DisclosureRail
              key={item.title}
              item={item}
              index={index}
              active={isInView}
            />
          ))}
        </ol>

        {/* Final disclosure */}
        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 16 }
          }
          animate={
            isInView
              ? { opacity: 1, y: 0 }
              : undefined
          }
          transition={{
            duration: 0.6,
            delay: reduceMotion ? 0 : 1.2,
            ease,
          }}
          className="mt-8 border-l-2 border-[#9A83FF] pl-5"
        >
          <p className="text-sm font-semibold text-[#E2D8FF]">
            Verification is not a security guarantee.
          </p>

          <p className="mt-1 max-w-[780px] text-sm leading-relaxed text-[#A1A1B5]">
            A successful check does not establish that
            an entire account or the Stellar network
            is fully quantum-safe.
          </p>
        </motion.div>
      </div>
    </section>
  )
}

export default Limitations
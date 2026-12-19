import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Play } from 'lucide-react'

type HeroProps = {
  onHowItWorksClick: () => void
}

const ease = [0.2, 0, 0, 1] as const

function Hero({ onHowItWorksClick }: HeroProps) {
  const reduceMotion = useReducedMotion()

  const explorePlatform = () => {
    document.getElementById('features')?.scrollIntoView({
      behavior: reduceMotion ? 'instant' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section
      id="home"
      className="relative pt-36 sm:pt-40 lg:pt-44"
    >
      {/* Hero content */}
      <div className="relative z-10 mx-auto max-w-[1100px] px-5 text-center sm:px-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#7655E8]/25 bg-[#7655E8]/[0.08] px-4 py-2"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#A994FF] shadow-[0_0_10px_#A994FF]" />

          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C5B9FF] sm:text-[11px]">
            Post-quantum security
          </span>
        </motion.div>

        <motion.h1
          initial={reduceMotion ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.12, ease }}
          className="font-['Fraunces',Georgia,serif] text-[clamp(3.1rem,7.2vw,7rem)] font-medium leading-[0.98] tracking-[-0.055em] text-[#F8FAFC]"
        >
          Security beyond
          <br />

          <span className="bg-gradient-to-r from-[#B7A8FF] via-[#D2C9FF] to-[#8AB4FF] bg-clip-text text-transparent">
            the quantum horizon.
          </span>
        </motion.h1>

        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease }}
          className="mx-auto mt-6 max-w-[610px] text-[15px] leading-relaxed text-[#A1A1B5] sm:text-[17px]"
        >
          Scan, audit, and strengthen Stellar accounts against
          post-quantum security risks with Bulwark.
        </motion.p>

        {/* Actions */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <motion.button
            type="button"
            onClick={explorePlatform}
            whileHover={reduceMotion ? undefined : { y: -3 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="group inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-[#7655E8] px-6 text-sm font-semibold text-white shadow-[0_0_30px_rgba(118,85,232,0.25)] transition-colors duration-300 hover:bg-[#8669F0]"
          >
            Explore Bulwark

            <ArrowRight
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </motion.button>

          <motion.button
            type="button"
            onClick={onHowItWorksClick}
            whileHover={reduceMotion ? undefined : { y: -3 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.03] px-6 text-sm font-medium text-[#E2E2EC] transition-colors duration-300 hover:border-[#9A83FF]/40 hover:bg-white/[0.06] hover:text-white"
          >
            <Play size={15} />
            How it works
          </motion.button>
        </motion.div>
      </div>

      {/* Space reserved for the quantum sphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none mt-2 h-[240px] sm:h-[340px] lg:h-[420px]"
      />
    </section>
  )
}

export default Hero
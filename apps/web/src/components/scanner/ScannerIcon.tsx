import { motion, useReducedMotion } from 'motion/react'

export default function ScannerIcon() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      {/* Ambient glow */}
      <div className="absolute inset-2 rounded-full bg-[#7655E8]/20 blur-2xl" />

      {/* Outer rotating ring */}
      <motion.div
        className="absolute inset-0 rounded-full border border-dashed border-[#8AB4FF]/30"
        animate={reduceMotion ? {} : { rotate: 360 }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <svg
        viewBox="0 0 100 100"
        className="relative h-20 w-20"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M50 10 L82 23 V48 C82 68 68 82 50 90 C32 82 18 68 18 48 V23 Z"
          stroke="#8AB4FF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        />

        <motion.path
          d="M35 50 L46 61 L66 38"
          stroke="#B7A8FF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 0.8,
            delay: 1.2,
            ease: 'easeOut',
          }}
        />
      </svg>
    </div>
  )
}
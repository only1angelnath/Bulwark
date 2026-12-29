
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowRight, Play, ScanSearch, FlaskConical } from 'lucide-react'

type HeroProps = {
  onHowItWorksClick: () => void
  onScanClick?: (address: string) => void
}

const ease = [0.2, 0.7, 0.2, 1] as const

function Hero({
  onHowItWorksClick,
  onScanClick,
}: HeroProps) {
  const reduceMotion = useReducedMotion()

  const [address, setAddress] = useState('')
  const [error, setError] = useState('')

  const handleScan = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const account = address.trim()

    if (!/^[GC][A-Z2-7]{55}$/.test(account)) {
      setError('Enter a valid Stellar public account address.')
      return
    }

    setError('')

    if (onScanClick) {
      onScanClick(account)
    } else {
      setError('Account scanning is not connected yet.')
    }
  }

  return (
    <section
      id="home"
      className="relative pt-28 sm:pt-32 lg:pt-36"
    >
      {/* Hero content */}
      <div className="relative z-10 mx-auto max-w-[1100px] px-5 text-center sm:px-8">

        {/* Security and Testnet badges */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="mb-6 inline-flex flex-wrap items-center justify-center gap-3"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--pq)]/30 bg-[var(--pq)]/10 px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-[var(--pq)]" />

            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--pq)] sm:text-xs">
              Post-quantum security
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2">
            <FlaskConical
              size={13}
              className="text-[var(--ink-2)]"
            />

            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-2)] sm:text-xs">
              Testnet
            </span>
          </div>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          initial={reduceMotion ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.12, ease }}
          className="font-[family-name:var(--font-display)] text-[clamp(2.8rem,6.5vw,6.5rem)] font-medium leading-[1.02] tracking-[-0.055em] text-[var(--ink)]"
        >
          Don't just add a
          <br className="hidden sm:block" />
          {' '}post-quantum key.

          <br />

          <span className="bg-gradient-to-r from-[var(--pq)] to-[#B8A4FF] bg-clip-text text-transparent">
            Prove it protects you.
          </span>
        </motion.h1>

        {/* Description */}
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease }}
          className="mx-auto mt-5 max-w-[650px] font-[family-name:var(--font-body)] text-base leading-relaxed text-[var(--ink-2)] sm:mt-6 sm:text-lg"
        >
          Scan, audit, and strengthen Stellar accounts with
          post-quantum security tools. Built for the Stellar
          testnet.
        </motion.p>

        {/* Account scanner */}
        <motion.form
          onSubmit={handleScan}
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease }}
          className="mx-auto mt-7 max-w-[620px]"
        >
          <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-2)] sm:flex-row sm:items-center">

            <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
              <ScanSearch
                size={20}
                className="shrink-0 text-[var(--ink-3)]"
              />

              <input
                type="text"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value)
                  setError('')
                }}
                placeholder="Enter Stellar account address"
                aria-label="Stellar account address"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'scan-error' : undefined}
                autoComplete="off"
                spellCheck={false}
                className="w-full min-w-0 bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
              />
            </div>

            <motion.button
              type="submit"
              whileHover={reduceMotion ? undefined : { y: -2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="group inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] transition-opacity duration-300 hover:opacity-90"
            >
              Scan account

              <ArrowRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </motion.button>
          </div>

          {error && (
            <p
              id="scan-error"
              role="alert"
              className="mt-3 text-sm text-[var(--ink-2)]"
            >
              {error}
            </p>
          )}
        </motion.form>

        {/* How it works */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45, ease }}
          className="mt-4 flex justify-center"
        >
          <motion.button
            type="button"
            onClick={onHowItWorksClick}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="inline-flex items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-sm font-medium text-[var(--ink-2)] transition-colors duration-300 hover:text-[var(--ink)]"
          >
            <Play size={15} />
            How it works
          </motion.button>
          <Link to="/dashboard/auditor" className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[var(--pq)] hover:underline">
            Try the live demo <ArrowRight size={15} />
          </Link>
        </motion.div>
      </div>

      {/* Reduced space for the quantum background */}
      <div
        aria-hidden="true"
        className="pointer-events-none mt-2 h-[100px] sm:h-[140px] lg:h-[180px]"
      />
    </section>
  )
}

export default Hero

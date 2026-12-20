import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'

import {
  ArrowUp,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react'

const links = [
  { label: 'Platform', href: '#features' },
  { label: 'Security', href: '#security' },
  { label: 'Limitations', href: '#limitations' },
  { label: 'FAQ', href: '#faq' },
]

const ease = [0.22, 1, 0.36, 1] as const

// ==========================================
// QUANTUM BACKGROUND
// ==========================================

function QuantumWaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let frame = 0
    let elapsed = 0
    let lastTime = 0
    let visible = true

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )

    const TAU = Math.PI * 2

    const random = (seed: number) => {
      const value =
        Math.sin(seed * 127.1 + 311.7) * 43758.5453

      return value - Math.floor(value)
    }

    type Particle = {
      x: number
      depth: number
      size: number
      brightness: number
      phase: number
      color: string
    }

    const particles: Particle[] = []

    const palette = [
      '#7655E8',
      '#9A83FF',
      '#B69AFF',
      '#D4C2FF',
      '#5B45BD',
    ]

    // ======================================
    // GENERATE PARTICLES
    // ======================================

    const generateParticles = () => {
      particles.length = 0

      const mobile = width < 768

      const columns = mobile ? 120 : 280
      const rows = mobile ? 40 : 75

      for (let row = 0; row < rows; row++) {
        const depth = row / (rows - 1)

        for (let col = 0; col < columns; col++) {
          const seed = row * columns + col

          particles.push({
            x:
              col / (columns - 1) +
              (random(seed + 1) - 0.5) * 0.006,

            depth:
              depth +
              (random(seed + 2) - 0.5) * 0.012,

            size:
              0.45 + random(seed + 3) * 0.85,

            brightness:
              0.35 + random(seed + 4) * 0.65,

            phase:
              random(seed + 5) * TAU,

            color:
              palette[
                Math.floor(
                  random(seed + 6) * palette.length,
                )
              ],
          })
        }
      }
    }

    // ======================================
    // DRAW BACKGROUND WAVE
    // ======================================

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      if (!width || !height) return

      const time = elapsed * 0.00025

      // Soft purple atmospheric lighting.
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.25,
        0,
        width * 0.5,
        height * 0.25,
        width * 0.6,
      )

      glow.addColorStop(
        0,
        'rgba(118,85,232,0.12)',
      )

      glow.addColorStop(
        0.5,
        'rgba(118,85,232,0.04)',
      )

      glow.addColorStop(
        1,
        'rgba(118,85,232,0)',
      )

      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)

      // ====================================
      // FLOWING PARTICLE FIELD
      // ====================================

      for (const p of particles) {
        const depth = Math.max(0, p.depth)

        const perspective = Math.pow(depth, 1.6)

        const wave =
          Math.sin(
            p.x * 9 +
            depth * 3.5 +
            time,
          ) * 0.09

        const secondaryWave =
          Math.sin(
            p.x * 18 -
            depth * 4 -
            time * 0.7,
          ) * 0.035

        const broadWave =
          Math.cos(
            p.x * 5 +
            depth * 2 +
            time * 0.6,
          ) * 0.045

        const px = p.x * width

        const py =
          height *
          (
            0.08 +
            perspective * 0.8 +
            wave +
            secondaryWave +
            broadWave
          )

        const crest = Math.exp(
          -Math.pow(
            (depth - 0.28) / 0.25,
            2,
          ),
        )

        const shimmer =
          0.85 +
          Math.sin(
            time * 2 + p.phase,
          ) * 0.15

        const opacity = Math.min(
          1,
          p.brightness *
            (0.2 + crest * 0.8) *
            shimmer,
        )

        const size =
          p.size *
          (0.65 + perspective * 1.5)

        if (
          px < 0 ||
          px > width ||
          py < 0 ||
          py > height
        ) {
          continue
        }

        ctx.globalAlpha = opacity
        ctx.fillStyle = p.color

        ctx.beginPath()
        ctx.arc(px, py, size, 0, TAU)
        ctx.fill()
      }

      ctx.globalAlpha = 1

      // ====================================
      // FADE INTO FOOTER BACKGROUND
      // ====================================

      ctx.globalCompositeOperation = 'destination-in'

      const fade = ctx.createLinearGradient(
        0,
        0,
        0,
        height,
      )

      fade.addColorStop(0, 'transparent')
      fade.addColorStop(0.08, 'black')
      fade.addColorStop(0.3, 'black')
      fade.addColorStop(0.55, 'rgba(0,0,0,0.4)')
      fade.addColorStop(0.8, 'rgba(0,0,0,0.08)')
      fade.addColorStop(1, 'transparent')

      ctx.fillStyle = fade
      ctx.fillRect(0, 0, width, height)

      ctx.globalCompositeOperation = 'source-over'
    }

    // ======================================
    // RESPONSIVE CANVAS
    // ======================================

    const resize = () => {
      const rect = canvas.getBoundingClientRect()

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        1.5,
      )

      width = rect.width
      height = rect.height

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)

      ctx.setTransform(
        dpr,
        0,
        0,
        dpr,
        0,
        0,
      )

      generateParticles()
      draw()
    }

    // ======================================
    // ANIMATION LOOP
    // ======================================

    const animate = (time: number) => {
      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 16

      lastTime = time
      elapsed += delta

      draw()

      frame = requestAnimationFrame(animate)
    }

    const updateMotion = () => {
      cancelAnimationFrame(frame)
      lastTime = 0

      if (
        reducedMotion.matches ||
        document.hidden ||
        !visible
      ) {
        draw()
        return
      }

      frame = requestAnimationFrame(animate)
    }

    const resizeObserver = new ResizeObserver(resize)

    resizeObserver.observe(canvas)

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        updateMotion()
      },
    )

    visibilityObserver.observe(canvas)

    resize()
    updateMotion()

    reducedMotion.addEventListener(
      'change',
      updateMotion,
    )

    document.addEventListener(
      'visibilitychange',
      updateMotion,
    )

    return () => {
      cancelAnimationFrame(frame)

      resizeObserver.disconnect()
      visibilityObserver.disconnect()

      reducedMotion.removeEventListener(
        'change',
        updateMotion,
      )

      document.removeEventListener(
        'visibilitychange',
        updateMotion,
      )
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none
        absolute inset-0
        overflow-hidden
      "
    >
      <canvas
        ref={canvasRef}
        className="
          absolute inset-0
          h-full w-full
        "
      />

      {/* Keep footer content readable */}
      <div
        className="
          absolute inset-0
          bg-gradient-to-b
          from-transparent
          via-[var(--bg)]/70
          to-[var(--bg)]
        "
      />
    </div>
  )
}

// ==========================================
// FOOTER
// ==========================================

function Footer() {
  const reduceMotion = useReducedMotion()

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'instant' : 'smooth',
    })
  }

  return (
    <footer
      className="
        relative isolate overflow-hidden
        bg-[var(--bg)]
      "
    >
      {/* Animated background */}
      <QuantumWaveBackground />

      {/* Top divider */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, ease }}
        className="
          relative h-px origin-center
          bg-gradient-to-r
          from-transparent
          via-[#B69AFF]/50
          to-transparent
        "
      />

      {/* Footer content */}
      <div
        className="
          relative z-10
          mx-auto max-w-[1120px]
          px-5 pt-20 sm:px-8
          lg:pt-28
        "
      >
        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease }}
          className="
            grid gap-8 pb-10
            sm:grid-cols-2
            md:grid-cols-[1.5fr_0.8fr_1fr]
          "
        >
          {/* Brand */}
          <div>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Bulwark — back to top"
              className="
                group inline-flex
                items-center gap-3
              "
            >
              <span
                className="
                  flex h-11 w-11
                  items-center justify-center
                  rounded-xl
                  border border-[#B69AFF]/30
                  bg-[#7655E8]/15
                  text-[#B69AFF]
                  transition-all duration-300
                  group-hover:border-[#B69AFF]/70
                  group-hover:text-white
                "
              >
                <ShieldCheck
                  size={25}
                  strokeWidth={1.7}
                />
              </span>

              <span
                className="
                  font-['Fraunces',Georgia,serif]
                  text-[30px] font-semibold
                  tracking-[-0.045em]
                  text-[#F8FAFC]
                  transition-colors duration-300
                  group-hover:text-[#B69AFF]
                "
              >
                Bulwark
              </span>
            </button>

            <p
              className="
                mt-3 max-w-[320px]
                text-[14px] leading-[1.8]
                text-[#B8BACB]
              "
            >
              Post-quantum readiness and
              verification for Stellar.
            </p>

            <p
              className="
                mt-3 text-[13px]
                leading-[1.7] text-[#B69AFF]
              "
            >
              Don't just add a post-quantum key.
              <br />
              Prove it protects you.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3
              className="
                mb-3 font-mono text-[11px]
                uppercase tracking-[0.2em]
                text-[#B69AFF]
              "
            >
              Explore
            </h3>

            <nav
              aria-label="Footer navigation"
              className="
                flex flex-col items-start gap-2
              "
            >
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="
                    group inline-flex
                    items-center gap-2
                    text-[14px] text-[#CBD5E1]
                    transition-colors duration-300
                    hover:text-white
                  "
                >
                  <span
                    className="
                      h-px w-0 bg-[#B69AFF]
                      transition-all duration-300
                      group-hover:w-3
                    "
                  />

                  {link.label}

                  <ArrowUpRight
                    size={13}
                    className="
                      text-[#B69AFF] opacity-0
                      transition-opacity duration-300
                      group-hover:opacity-100
                    "
                  />
                </a>
              ))}
            </nav>
          </div>

          {/* Project status */}
          <div>
            <h3
              className="
                mb-3 font-mono text-[11px]
                uppercase tracking-[0.2em]
                text-[#B69AFF]
              "
            >
              Project status
            </h3>

            <div
              className="
                rounded-xl
                border border-[#9A83FF]/20
                bg-[#7655E8]/[0.06]
                p-4 backdrop-blur-sm
                transition-colors duration-300
                hover:border-[#B69AFF]/50
              "
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="
                    h-2 w-2 rounded-full
                    bg-[#B69AFF]
                    shadow-[0_0_10px_#9A83FF]
                  "
                />

                <span
                  className="
                    text-[14px] font-semibold
                    text-white
                  "
                >
                  Stellar Testnet
                </span>
              </div>

              <p
                className="
                  mt-2 text-[13px]
                  leading-[1.7] text-[#B8BACB]
                "
              >
                Experimental prototype.
                <br />
                Not independently audited.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Copyright bar */}
        <div
          className="
            flex flex-col gap-3
            border-t border-white/10 py-5
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <p className="text-[12px] text-[#94A3B8]">
            © {new Date().getFullYear()} Bulwark.
            {' '}Built for the Stellar ecosystem.
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="
              group inline-flex w-fit
              items-center gap-2
              text-[13px] text-[#CBD5E1]
              transition-colors duration-300
              hover:text-white
            "
          >
            Back to top

            <ArrowUp
              size={15}
              className="
                text-[#B69AFF]
                transition-transform duration-300
                group-hover:-translate-y-1
              "
            />
          </button>
        </div>
      </div>
    </footer>
  )
}

export default Footer
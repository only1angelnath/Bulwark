import { useEffect, useRef } from 'react'

const TAU = Math.PI * 2

const PURPLE = '#9A83FF'
const LAVENDER = '#B69AFF'
const CORE = '#F1E9FF'
const DEEP_PURPLE = '#7655E8'

type OrbitParticle = {
  angle: number
  orbit: number
  radius: number
  size: number
  brightness: number
  offset: number
  speed: number
}

type FlowParticle = {
  angle: number
  progress: number
  spread: number
  size: number
  brightness: number
  speed: number
  phase: number
  length: number
}

function random(seed: number) {
  const value =
    Math.sin(seed * 127.1 + 311.7) * 43758.5453

  return value - Math.floor(value)
}

function rgba(hex: string, opacity: number) {
  const value = hex.replace('#', '')

  const r = parseInt(value.substring(0, 2), 16)
  const g = parseInt(value.substring(2, 4), 16)
  const b = parseInt(value.substring(4, 6), 16)

  return `rgba(${r}, ${g}, ${b}, ${opacity})`
}

// ==========================================
// QUANTUM ENERGY FIELD
// ==========================================

function QuantumSphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let animationId = 0
    let elapsed = 0
    let lastTime = 0
    let lastScrollTime = 0

    let scatter = 0
    let scatterTarget = 0
    let scrollDirection = 1
    let direction = 1

    let previousScroll = window.scrollY

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )

    // ======================================
    // CENTRAL QUANTUM ORBITS
    // ======================================

    const orbits = [
      { tilt: 0.15, rotation: 0.1 },
      { tilt: 0.55, rotation: 0.8 },
      { tilt: 0.9, rotation: 1.55 },
      { tilt: 1.15, rotation: 2.3 },
      { tilt: 0.65, rotation: 2.9 },
      { tilt: 0.35, rotation: 3.8 },
      { tilt: 1.35, rotation: 4.6 },
    ]

    const particles: OrbitParticle[] = []

    const particlesPerOrbit = 520

    orbits.forEach((_, orbitIndex) => {
      for (let i = 0; i < particlesPerOrbit; i++) {
        const seed = orbitIndex * particlesPerOrbit + i

        particles.push({
          angle:
            (i / particlesPerOrbit) * TAU +
            (random(seed + 1) - 0.5) * 0.025,

          orbit: orbitIndex,

          radius: 0.92 + random(seed + 2) * 0.12,

          size: 0.45 + random(seed + 3) * 0.85,

          brightness: 0.35 + random(seed + 4) * 0.65,

          offset: (random(seed + 5) - 0.5) * 0.035,

          speed: 0.8 + random(seed + 6) * 0.4,
        })
      }
    })

    // ======================================
    // OUTWARD ENERGY STREAMS
    // ======================================

    const streams: FlowParticle[] = []

    const streamAngles = [
      -2.85,
      -2.35,
      -1.9,
      -1.25,
      -0.65,
      -0.15,
      0.45,
      0.95,
      1.9,
      2.45,
    ]

    const particlesPerStream = 210

    streamAngles.forEach((angle, streamIndex) => {
      for (let i = 0; i < particlesPerStream; i++) {
        const seed =
          10000 + streamIndex * particlesPerStream + i

        streams.push({
          angle,

          progress: random(seed + 1),

          spread: (random(seed + 2) - 0.5) * 0.13,

          size: 0.4 + random(seed + 3) * 1.1,

          brightness: 0.2 + random(seed + 4) * 0.7,

          speed: 0.08 + random(seed + 5) * 0.12,

          phase: random(seed + 6) * TAU,

          length: 2.2 + random(seed + 7) * 2.8,
        })
      }
    })

    // ======================================
    // SCROLL REACTION
    // ======================================

    const handleScroll = () => {
      const currentScroll = window.scrollY
      const delta = currentScroll - previousScroll

      previousScroll = currentScroll

      if (reducedMotion.matches || delta === 0) return

      scrollDirection = delta > 0 ? 1 : -1
      lastScrollTime = performance.now()

      const strength = Math.min(
        Math.abs(delta) / 65,
        1,
      )

      scatterTarget = Math.max(
        scatterTarget,
        0.22 + strength * 0.78,
      )
    }

    // ======================================
    // GLOWING CENTRAL CORE
    // ======================================

    const drawCore = (
      centerX: number,
      centerY: number,
      radius: number,
    ) => {
      const pulse =
        1 + Math.sin(elapsed * 0.0015) * 0.06

      const glowRadius = radius * 0.55 * pulse

      const glow = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        glowRadius,
      )

      glow.addColorStop(0, rgba(CORE, 0.95))
      glow.addColorStop(0.06, rgba(CORE, 0.85))
      glow.addColorStop(0.16, rgba(LAVENDER, 0.55))
      glow.addColorStop(0.35, rgba(PURPLE, 0.25))
      glow.addColorStop(0.65, rgba(DEEP_PURPLE, 0.1))
      glow.addColorStop(1, rgba(DEEP_PURPLE, 0))

      ctx.fillStyle = glow

      ctx.beginPath()
      ctx.arc(centerX, centerY, glowRadius, 0, TAU)
      ctx.fill()

      const coreSize = Math.max(
        2,
        radius * 0.025 * pulse,
      )

      ctx.fillStyle = CORE
      ctx.shadowColor = LAVENDER
      ctx.shadowBlur = 18

      ctx.beginPath()
      ctx.arc(centerX, centerY, coreSize, 0, TAU)
      ctx.fill()

      ctx.shadowBlur = 0
    }

    // ======================================
    // ENERGY STREAMS
    // ======================================

    const drawStreams = (
      centerX: number,
      centerY: number,
      radius: number,
    ) => {
      const time = elapsed * 0.001

      for (const p of streams) {
        const progress =
          (p.progress + time * p.speed) % 1

        const distance =
          radius * (0.85 + progress * p.length)

        const wave =
          Math.sin(
            progress * 5 +
            time * 0.6 +
            p.phase,
          ) * 0.045

        const angle =
          p.angle +
          p.spread * progress +
          wave

        const scatterDistance =
          scatter * radius * progress * 0.65

        const x =
          centerX +
          Math.cos(angle) *
            (distance + scatterDistance)

        const y =
          centerY +
          Math.sin(angle) *
            (distance + scatterDistance) -
          scatterDistance * 0.25 * direction

        if (
          x < -5 ||
          x > width + 5 ||
          y < -5 ||
          y > height + 5
        ) {
          continue
        }

        // Fade the streams naturally at both ends.
        const fade =
          Math.sin(progress * Math.PI)

        const shimmer =
          0.75 +
          Math.sin(time * 2 + p.phase) * 0.25

        const opacity =
          p.brightness *
          fade *
          shimmer *
          0.7

        const size =
          p.size * (0.7 + fade * 0.45)

        ctx.fillStyle = rgba(
          progress < 0.3 ? LAVENDER : PURPLE,
          opacity,
        )

        ctx.beginPath()
        ctx.arc(x, y, size, 0, TAU)
        ctx.fill()
      }
    }

    // ======================================
    // MAIN QUANTUM DRAW
    // ======================================

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      if (!width || !height) return

      const mobile = width < 768

      const radius = mobile
        ? Math.min(width * 0.36, height * 0.4)
        : Math.min(width * 0.22, height * 0.42)

      const centerX = width * 0.5
      const centerY = height * 0.53

      const time = elapsed * 0.00018
      const rotation = time * 0.45

      const cosRotation = Math.cos(rotation)
      const sinRotation = Math.sin(rotation)

      // ==================================
      // AMBIENT ATMOSPHERE
      // ==================================

      const atmosphere = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        radius * 1.6,
      )

      atmosphere.addColorStop(
        0,
        rgba(DEEP_PURPLE, 0.18),
      )

      atmosphere.addColorStop(
        0.5,
        rgba(PURPLE, 0.07),
      )

      atmosphere.addColorStop(
        1,
        rgba(PURPLE, 0),
      )

      ctx.fillStyle = atmosphere

      ctx.beginPath()
      ctx.arc(
        centerX,
        centerY,
        radius * 1.6,
        0,
        TAU,
      )
      ctx.fill()

      // Energy streams extend from the sphere.
      drawStreams(centerX, centerY, radius)

      // ==================================
      // CENTRAL PARTICLE ORBITS
      // ==================================

      for (const p of particles) {
        const orbit = orbits[p.orbit]

        const angle =
          p.angle +
          time * p.speed * (p.orbit % 2 ? -1 : 1)

        const cosAngle = Math.cos(angle)
        const sinAngle = Math.sin(angle)

        const r = radius * p.radius

        const x = cosAngle * r
        const y = sinAngle * r * Math.cos(orbit.tilt)
        const z = sinAngle * r * Math.sin(orbit.tilt)

        const rotatedX =
          x * Math.cos(orbit.rotation) -
          y * Math.sin(orbit.rotation)

        const rotatedY =
          x * Math.sin(orbit.rotation) +
          y * Math.cos(orbit.rotation)

        const finalX =
          rotatedX * cosRotation -
          z * sinRotation

        const finalZ =
          rotatedX * sinRotation +
          z * cosRotation

        const depth = Math.max(
          0,
          Math.min(1, (finalZ / radius + 1) / 2),
        )

        const perspective = 1 + depth * 0.12

        const scatterAmount =
          scatter * radius * 0.42

        const px =
          centerX +
          finalX * perspective +
          cosAngle * scatterAmount +
          p.offset * radius

        const py =
          centerY +
          rotatedY * perspective +
          sinAngle * scatterAmount -
          scatterAmount * 0.35 * direction

        const shimmer =
          0.8 +
          Math.sin(
            time * 3 + p.angle * 8 + p.orbit,
          ) * 0.2

        const opacity = Math.min(
          0.95,
          p.brightness *
            (0.28 + depth * 0.72) *
            shimmer *
            (1 - scatter * 0.2),
        )

        const size =
          p.size *
          (0.7 + depth * 0.65) *
          (mobile ? 0.85 : 1)

        ctx.fillStyle = rgba(
          depth > 0.72 ? LAVENDER : PURPLE,
          opacity,
        )

        ctx.beginPath()
        ctx.arc(px, py, size, 0, TAU)
        ctx.fill()
      }

      // Keep the bright core above everything.
      drawCore(centerX, centerY, radius)
    }

    // ======================================
    // RESPONSIVE CANVAS
    // ======================================

    const resize = () => {
      const rect = canvas.getBoundingClientRect()

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2,
      )

      width = rect.width
      height = rect.height

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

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

      if (time - lastScrollTime > 150) {
        scatterTarget = 0
      }

      const speed =
        scatterTarget > scatter ? 0.009 : 0.0035

      const easing = 1 - Math.exp(-delta * speed)

      scatter += (scatterTarget - scatter) * easing

      direction +=
        (scrollDirection - direction) * easing

      if (scatter < 0.001 && scatterTarget === 0) {
        scatter = 0
      }

      draw()

      animationId = requestAnimationFrame(animate)
    }

    const updateMotion = () => {
      cancelAnimationFrame(animationId)
      lastTime = 0

      if (reducedMotion.matches || document.hidden) {
        scatter = 0
        scatterTarget = 0
        draw()
      } else {
        animationId = requestAnimationFrame(animate)
      }
    }

    const resizeObserver = new ResizeObserver(resize)

    resizeObserver.observe(canvas)

    resize()
    updateMotion()

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    })

    reducedMotion.addEventListener('change', updateMotion)

    document.addEventListener(
      'visibilitychange',
      updateMotion,
    )

    return () => {
      cancelAnimationFrame(animationId)

      resizeObserver.disconnect()

      window.removeEventListener('scroll', handleScroll)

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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 block h-full w-full"
    />
  )
}

// ==========================================
// QUANTUM BACKGROUND
// ==========================================

function QuantumBackground() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none fixed inset-0
        z-0 overflow-hidden bg-[var(--bg)]
      "
    >
      {/* Ambient purple atmosphere */}
      <div
        className="
          absolute inset-0
          bg-[radial-gradient(ellipse_at_50%_85%,#7655E8,transparent_65%)]
          opacity-[0.12]
        "
      />

      {/* Quantum sphere and outward energy streams */}
      <div
        className="
          absolute inset-x-0 bottom-0 mx-auto
          h-[clamp(320px,55vh,650px)]
          w-full max-w-[1600px]
        "
      >
        <QuantumSphere />
      </div>

      {/* Readability overlay */}
      <div
        className="
          absolute inset-0
          bg-gradient-to-b
          from-[var(--bg)]/90
          via-[var(--bg)]/20
          to-transparent
        "
      />
    </div>
  )
}

export default QuantumBackground
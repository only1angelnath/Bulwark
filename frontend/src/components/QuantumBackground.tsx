import { useEffect, useRef } from 'react'

type Particle = {
  x: number
  y: number
  z: number
  size: number
  scatterX: number
  scatterY: number
  scatterZ: number
}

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
    let rotation = 0
    let lastTime = 0
    let lastScrollTime = 0
    let previousScroll = window.scrollY

    let scatter = 0
    let scatterTarget = 0
    let scrollDirection = 1
    let direction = 1

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )

    const particles: Particle[] = []
    const count = 2400
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))

    // Generate a permanent sphere structure.
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const radius = Math.sqrt(1 - y * y)
      const angle = goldenAngle * i

      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius

      const random = ((i * 73) % 100) / 100
      const spread = 0.35 + random * 0.9

      particles.push({
        x,
        y,
        z,
        size: 0.6 + ((i * 17) % 100) / 100,

        // Each particle has its own scatter direction.
        scatterX: x * spread,
        scatterY: y * spread,
        scatterZ: z * spread,
      })
    }

    const handleScroll = () => {
      const currentScroll = window.scrollY
      const delta = currentScroll - previousScroll

      previousScroll = currentScroll

      if (reducedMotion.matches || delta === 0) return

      scrollDirection = delta > 0 ? 1 : -1
      lastScrollTime = performance.now()

      // Faster scrolling produces stronger scattering.
      const strength = Math.min(
        Math.abs(delta) / 65,
        1,
      )

      scatterTarget = Math.max(
        scatterTarget,
        0.22 + strength * 0.78,
      )
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      if (!width || !height) return

      const mobile = width < 768
      const large = width >= 1600

      // Responsive sphere sizing.
      const radius = mobile
        ? Math.min(width * 0.46, height * 0.85)
        : Math.min(
            width * (large ? 0.32 : 0.38),
            height * 0.95,
          )

      const centerX = width / 2
      const centerY = height * 0.87

      const cos = Math.cos(rotation)
      const sin = Math.sin(rotation)

      // Directional movement during scrolling.
      const drift = scatter * radius * 0.18

      for (const p of particles) {
        const x = p.x * cos - p.z * sin
        const z = p.x * sin + p.z * cos

        const sx =
          p.scatterX * cos - p.scatterZ * sin

        const sz =
          p.scatterX * sin + p.scatterZ * cos

        // Scatter outward, then return to original positions.
        const px =
          centerX +
          x * radius +
          sx * radius * scatter * 0.85

        const py =
          centerY +
          p.y * radius +
          p.scatterY * radius * scatter * 0.85 -
          drift * direction

        const depth = Math.max(
          0,
          Math.min(1, (z + 1) / 2),
        )

        const edge = 1 - Math.abs(z)

        const opacity = Math.min(
          0.95,
          (0.12 + depth * 0.48 + edge * 0.32) *
            (1 - scatter * 0.25),
        )

        const size =
          p.size *
          (0.65 + depth * 0.65) *
          (1 + scatter * 0.15)

        if (
          px < -5 ||
          px > width + 5 ||
          py < -5 ||
          py > height + 5
        ) {
          continue
        }

        ctx.beginPath()
        ctx.arc(px, py, size, 0, Math.PI * 2)

        ctx.fillStyle =
          x > 0
            ? `rgba(138, 180, 255, ${opacity})`
            : `rgba(167, 139, 255, ${opacity})`

        ctx.fill()
      }
    }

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

    const animate = (time: number) => {
      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 16

      lastTime = time

      // Once scrolling stops, rebuild the sphere.
      if (time - lastScrollTime > 150) {
        scatterTarget = 0
      }

      // Smooth outward explosion and inward attraction.
      const speed = scatterTarget > scatter
        ? 0.009
        : 0.0035

      const easing = 1 - Math.exp(-delta * speed)

      scatter += (scatterTarget - scatter) * easing

      direction +=
        (scrollDirection - direction) * easing

      if (scatter < 0.001 && scatterTarget === 0) {
        scatter = 0
      }

      // Keep the sphere rotating.
      rotation += delta * (0.00012 + scatter * 0.0002)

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

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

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
      observer.disconnect()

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

function FlowBackground() {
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

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      if (!width || !height) return

      const mobile = width < 768
      const lines = mobile ? 28 : 48
      const steps = mobile ? 90 : 160

      const time = elapsed * 0.00022

      for (let i = 0; i < lines; i++) {
        const progress = i / (lines - 1)
        const depth = Math.sin(progress * Math.PI)

        ctx.beginPath()

        for (let j = 0; j <= steps; j++) {
          const t = j / steps
          const x = t * width

          const wave =
            Math.sin(t * 7 + progress * 2.8 + time) *
            height *
            0.075

          const ripple =
            Math.sin(t * 15 - progress * 3 - time * 0.7) *
            height *
            0.025

          const y =
            height * (0.69 + progress * 0.29) +
            wave +
            ripple

          if (j === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        }

        const gradient = ctx.createLinearGradient(
          0,
          0,
          width,
          0,
        )

        gradient.addColorStop(0, 'rgba(118,85,232,0)')

        gradient.addColorStop(
          0.18,
          `rgba(118,85,232,${0.12 + depth * 0.22})`,
        )

        gradient.addColorStop(
          0.5,
          `rgba(167,139,255,${0.08 + depth * 0.16})`,
        )

        gradient.addColorStop(
          0.82,
          `rgba(138,180,255,${0.12 + depth * 0.22})`,
        )

        gradient.addColorStop(1, 'rgba(138,180,255,0)')

        ctx.strokeStyle = gradient
        ctx.lineWidth = 0.8
        ctx.stroke()
      }
    }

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

    const animate = (time: number) => {
      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 16

      lastTime = time
      elapsed += delta

      draw()

      animationId = requestAnimationFrame(animate)
    }

    const updateMotion = () => {
      cancelAnimationFrame(animationId)
      lastTime = 0

      if (reducedMotion.matches || document.hidden) {
        draw()
      } else {
        animationId = requestAnimationFrame(animate)
      }
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    resize()
    updateMotion()

    reducedMotion.addEventListener('change', updateMotion)
    document.addEventListener(
      'visibilitychange',
      updateMotion,
    )

    return () => {
      cancelAnimationFrame(animationId)
      observer.disconnect()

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
      className="absolute inset-0 h-full w-full"
    />
  )
}

function QuantumBackground() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none fixed inset-0
        z-0 overflow-hidden bg-[#0B0B12]
      "
    >
      {/* Ambient glow */}
      <div
        className="
          absolute inset-0
          bg-[radial-gradient(ellipse_at_50%_90%,rgba(118,85,232,0.16),transparent_65%)]
        "
      />

      {/* Flowing waves */}
      <div className="absolute inset-0 opacity-70">
        <FlowBackground />
      </div>

      {/* Quantum particle sphere */}
      <div
        className="
          absolute inset-x-0 bottom-0 mx-auto
          h-[clamp(240px,38vh,520px)]
          w-full max-w-[1800px]
        "
      >
        <QuantumSphere />
      </div>

      {/* Readability overlay */}
      <div
        className="
          absolute inset-0
          bg-gradient-to-b
          from-[#0B0B12]/80
          via-[#0B0B12]/25
          to-transparent
        "
      />
    </div>
  )
}

export default QuantumBackground
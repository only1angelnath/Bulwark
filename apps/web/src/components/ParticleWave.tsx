import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

type ParticleWaveProps = {
  className?: string
}

function ParticleWave({
  className = '',
}: ParticleWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', {
      alpha: true,
    })

    if (!ctx) return

    let width = 0
    let height = 0
    let frameId = 0
    let elapsed = 0
    let lastTime = 0
    let visible = true

    const layers = [
      {
        color: '142, 61, 220',
        opacity: 0.45,
        amplitude: 0.12,
        position: 0.42,
        speed: 0.25,
      },
      {
        color: '202, 72, 235',
        opacity: 0.7,
        amplitude: 0.15,
        position: 0.49,
        speed: 0.32,
      },
      {
        color: '238, 135, 255',
        opacity: 0.85,
        amplitude: 0.1,
        position: 0.53,
        speed: 0.38,
      },
      {
        color: '118, 85, 232',
        opacity: 0.5,
        amplitude: 0.13,
        position: 0.59,
        speed: 0.28,
      },
    ]

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height)

      const mobile = width < 768
      const columns = mobile ? 100 : 240
      const rows = mobile ? 20 : 32

      layers.forEach((layer, index) => {
        const t = time * layer.speed

        for (let row = 0; row < rows; row++) {
          const depth = row / rows

          for (let col = 0; col < columns; col++) {
            const x = col / columns
            const screenX = x * width

            const wave =
              Math.sin(x * 8 + t + index * 1.4) *
              layer.amplitude

            const ripple =
              Math.cos(x * 15 - t * 0.8 + depth * 2) *
              0.035

            const fold =
              Math.sin(x * 5 - t + depth * 3) *
              0.045

            const perspective =
              Math.pow(depth, 1.5) * 0.22

            const screenY =
              height *
              (
                layer.position +
                wave +
                ripple +
                fold +
                perspective
              )

            const edgeFade = Math.min(
              1,
              x * 10,
              (1 - x) * 10,
            )

            const depthFade =
              1 - depth * 0.7

            const shimmer =
              0.85 +
              Math.sin(
                x * 35 + depth * 8 + t,
              ) * 0.15

            const alpha =
              layer.opacity *
              edgeFade *
              depthFade *
              shimmer

            const radius =
              (mobile ? 0.65 : 0.85) +
              depth * 0.45

            ctx.fillStyle =
              `rgba(${layer.color}, ${alpha})`

            ctx.beginPath()
            ctx.arc(
              screenX,
              screenY,
              radius,
              0,
              Math.PI * 2,
            )
            ctx.fill()

            // Bright highlights along the wave crest
            if (row === 0 && index === 2) {
              ctx.fillStyle =
                `rgba(255, 195, 255, ${alpha * 0.8})`

              ctx.beginPath()
              ctx.arc(
                screenX,
                screenY,
                radius * 1.5,
                0,
                Math.PI * 2,
              )
              ctx.fill()
            }
          }
        }
      })
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()

      width = rect.width
      height = rect.height

      if (!width || !height) return

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        1.5,
      )

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      draw(elapsed)
    }

    const animate = (timestamp: number) => {
      if (!visible || reduceMotion) {
        frameId = 0
        lastTime = 0
        return
      }

      if (!lastTime) lastTime = timestamp

      const delta = Math.min(
        (timestamp - lastTime) / 1000,
        0.05,
      )

      lastTime = timestamp
      elapsed += delta

      draw(elapsed)

      frameId = requestAnimationFrame(animate)
    }

    const resizeObserver = new ResizeObserver(resize)

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting

        if (!visible) {
          cancelAnimationFrame(frameId)
          frameId = 0
          lastTime = 0
        } else if (!reduceMotion && !frameId) {
          frameId = requestAnimationFrame(animate)
        }
      },
      { threshold: 0 },
    )

    resizeObserver.observe(canvas)
    visibilityObserver.observe(canvas)

    resize()

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [reduceMotion])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`
        pointer-events-none
        absolute inset-0
        h-full w-full
        ${className}
      `}
    />
  )
}

export default ParticleWave
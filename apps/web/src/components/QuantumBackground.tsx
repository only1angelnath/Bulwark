import { useEffect, useId, useRef } from 'react'

// ==========================================
// BULWARK — INTERACTIVE QUANTUM NETWORK
// ==========================================

type Point = [number, number]
type Edge = [number, number]

const POINTS: Point[] = [
  // Top network
  [0, 80],
  [100, 95],
  [260, 0],
  [400, 65],
  [560, 0],
  [710, 80],
  [850, 0],
  [1000, 45],
  [1200, 0],

  // Upper network
  [0, 290],
  [160, 250],
  [300, 190],
  [480, 270],
  [650, 180],
  [810, 260],
  [980, 190],
  [1200, 260],

  // Middle network
  [0, 440],
  [125, 420],
  [270, 360],
  [410, 460],
  [600, 380],
  [750, 450],
  [900, 350],
  [1050, 430],
  [1200, 400],

  // Lower network
  [0, 620],
  [170, 580],
  [320, 650],
  [460, 560],
  [620, 650],
  [790, 570],
  [930, 640],
  [1090, 560],
  [1200, 630],

  // Bottom network
  [0, 820],
  [120, 740],
  [280, 820],
  [420, 720],
  [560, 820],
  [710, 740],
  [860, 820],
  [1020, 730],
  [1200, 820],
]

// ==========================================
// NETWORK CONNECTIONS
// ==========================================

const CONNECTIONS: Edge[] = [
  // Top
  [0, 1], [1, 2], [1, 3], [2, 3],
  [3, 4], [3, 5], [4, 5], [5, 6],
  [5, 7], [6, 7], [7, 8],

  // Upper
  [0, 9], [1, 9], [1, 10], [1, 11],
  [3, 11], [3, 12], [4, 13], [5, 13],
  [5, 14], [7, 14], [7, 15], [7, 16],
  [8, 16],

  [9, 10], [10, 11], [11, 12],
  [12, 13], [13, 14], [14, 15], [15, 16],

  // Middle
  [9, 17], [10, 17], [10, 18], [11, 18],
  [11, 19], [12, 19], [12, 20], [12, 21],
  [13, 21], [13, 22], [14, 22], [14, 23],
  [15, 23], [15, 24], [16, 24], [16, 25],

  [17, 18], [18, 19], [19, 20], [20, 21],
  [21, 22], [22, 23], [23, 24], [24, 25],

  // Lower
  [17, 26], [18, 26], [18, 27], [19, 27],
  [19, 28], [20, 28], [20, 29], [21, 29],
  [21, 30], [22, 30], [22, 31], [23, 31],
  [23, 32], [24, 32], [24, 33], [25, 33],
  [25, 34],

  [26, 27], [27, 28], [28, 29], [29, 30],
  [30, 31], [31, 32], [32, 33], [33, 34],

  // Bottom
  [26, 35], [26, 36], [27, 36], [27, 37],
  [28, 37], [28, 38], [29, 38], [29, 39],
  [30, 39], [30, 40], [31, 40], [31, 41],
  [32, 41], [32, 42], [33, 42], [33, 43],
  [34, 43],

  [35, 36], [36, 37], [37, 38], [38, 39],
  [39, 40], [40, 41], [41, 42], [42, 43],
]

// ==========================================
// NETWORK PATH
// ==========================================

const NETWORK_PATH = CONNECTIONS.map(([a, b]) => {
  const [x1, y1] = POINTS[a]
  const [x2, y2] = POINTS[b]

  return `M ${x1} ${y1} L ${x2} ${y2}`
}).join(' ')

// ==========================================
// INTERACTIVE QUANTUM NETWORK
// ==========================================

function QuantumNetwork() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  const svgRef = useRef<SVGSVGElement>(null)

  const cursorGlowRef = useRef<SVGRadialGradientElement>(null)
  const cursorMaskRef = useRef<SVGRadialGradientElement>(null)
  const hoverGroupRef = useRef<SVGGElement>(null)

  const lineId = `${id}-line`
  const nodeId = `${id}-node`
  const maskId = `${id}-mask`
  const shineId = `${id}-shine`

  const cursorGlowId = `${id}-cursor-glow`
  const cursorMaskId = `${id}-cursor-mask`
  const hoverNodeId = `${id}-hover-node`
  const hoverMaskId = `${id}-hover-mask`

  // ==========================================
  // MOUSE TRACKING
  // ==========================================

  useEffect(() => {
    const svg = svgRef.current
    const glow = cursorGlowRef.current
    const mask = cursorMaskRef.current
    const hoverGroup = hoverGroupRef.current

    if (!svg || !glow || !mask || !hoverGroup) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    )

    let animationFrame = 0

    let targetX = 600
    let targetY = 410

    let currentX = 600
    let currentY = 410

    let targetOpacity = 0
    let currentOpacity = 0

    // Smooth cursor movement
    const animate = () => {
      currentX += (targetX - currentX) * 0.12
      currentY += (targetY - currentY) * 0.12

      currentOpacity +=
        (targetOpacity - currentOpacity) * 0.1

      glow.setAttribute('cx', String(currentX))
      glow.setAttribute('cy', String(currentY))

      mask.setAttribute('cx', String(currentX))
      mask.setAttribute('cy', String(currentY))

      hoverGroup.style.opacity = String(currentOpacity)

      const moving =
        Math.abs(targetX - currentX) > 0.1 ||
        Math.abs(targetY - currentY) > 0.1 ||
        Math.abs(targetOpacity - currentOpacity) > 0.001

      if (moving) {
        animationFrame = window.requestAnimationFrame(animate)
      } else {
        animationFrame = 0
      }
    }

    const startAnimation = () => {
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(animate)
      }
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (reducedMotion.matches) return

      const matrix = svg.getScreenCTM()

      if (!matrix) return

      // Convert screen coordinates into SVG coordinates.
      // This keeps the glow aligned on every screen size.
      const point = new DOMPoint(
        event.clientX,
        event.clientY
      ).matrixTransform(matrix.inverse())

      targetX = point.x
      targetY = point.y

      // Start the glow at the cursor on first entry.
      if (currentOpacity < 0.01) {
        currentX = targetX
        currentY = targetY
      }

      targetOpacity = 1

      startAnimation()
    }

    const handleMouseLeave = () => {
      targetOpacity = 0
      startAnimation()
    }

    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        targetOpacity = 0
        currentOpacity = 0
        hoverGroup.style.opacity = '0'
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    document.documentElement.addEventListener(
      'mouseleave',
      handleMouseLeave
    )
    window.addEventListener('blur', handleMouseLeave)

    reducedMotion.addEventListener(
      'change',
      handleMotionChange
    )

    return () => {
      window.removeEventListener(
        'mousemove',
        handleMouseMove
      )

      document.documentElement.removeEventListener(
        'mouseleave',
        handleMouseLeave
      )

      window.removeEventListener(
        'blur',
        handleMouseLeave
      )

      reducedMotion.removeEventListener(
        'change',
        handleMotionChange
      )

      window.cancelAnimationFrame(animationFrame)
    }
  }, [])

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 820"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        {/* Thin purple network lines */}
        <linearGradient
          id={lineId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop
            offset="0%"
            stopColor="#8054C9"
            stopOpacity=".35"
          />

          <stop
            offset="35%"
            stopColor="#A47AE8"
            stopOpacity=".5"
          />

          <stop
            offset="70%"
            stopColor="#9565D9"
            stopOpacity=".4"
          />

          <stop
            offset="100%"
            stopColor="#6941AA"
            stopOpacity=".3"
          />
        </linearGradient>

        {/* Normal intersection glow */}
        <radialGradient id={nodeId}>
          <stop
            offset="0%"
            stopColor="#F3E5FF"
            stopOpacity="1"
          />

          <stop
            offset="15%"
            stopColor="#D9B4FF"
            stopOpacity=".95"
          />

          <stop
            offset="35%"
            stopColor="#A75BFF"
            stopOpacity=".6"
          />

          <stop
            offset="65%"
            stopColor="#8135E8"
            stopOpacity=".18"
          />

          <stop
            offset="100%"
            stopColor="#8135E8"
            stopOpacity="0"
          />
        </radialGradient>

        {/* Moving background shine */}
        <linearGradient
          id={shineId}
          gradientUnits="userSpaceOnUse"
          x1="-500"
          y1="0"
          x2="-100"
          y2="0"
        >
          <stop
            offset="0%"
            stopColor="#A477FF"
            stopOpacity="0"
          />

          <stop
            offset="35%"
            stopColor="#A477FF"
            stopOpacity=".15"
          />

          <stop
            offset="50%"
            stopColor="#E2C8FF"
            stopOpacity=".75"
          />

          <stop
            offset="65%"
            stopColor="#A477FF"
            stopOpacity=".15"
          />

          <stop
            offset="100%"
            stopColor="#A477FF"
            stopOpacity="0"
          />

          <animate
            attributeName="x1"
            values="-500;1200"
            dur="12s"
            repeatCount="indefinite"
          />

          <animate
            attributeName="x2"
            values="-100;1600"
            dur="12s"
            repeatCount="indefinite"
          />
        </linearGradient>

        {/* Darker centre for landing text */}
        <radialGradient id={maskId}>
          <stop
            offset="0%"
            stopColor="white"
            stopOpacity=".35"
          />

          <stop
            offset="35%"
            stopColor="white"
            stopOpacity=".55"
          />

          <stop
            offset="70%"
            stopColor="white"
            stopOpacity=".85"
          />

          <stop
            offset="100%"
            stopColor="white"
            stopOpacity="1"
          />
        </radialGradient>

        <mask id={`${maskId}-network`}>
          <rect
            width="1200"
            height="820"
            fill={`url(#${maskId})`}
          />
        </mask>

        {/* Mouse-following light */}
        <radialGradient
          ref={cursorGlowRef}
          id={cursorGlowId}
          gradientUnits="userSpaceOnUse"
          cx="600"
          cy="410"
          r="220"
        >
          <stop
            offset="0%"
            stopColor="#F0DCFF"
            stopOpacity="1"
          />

          <stop
            offset="25%"
            stopColor="#C69AFF"
            stopOpacity=".9"
          />

          <stop
            offset="60%"
            stopColor="#A366FF"
            stopOpacity=".65"
          />

          <stop
            offset="100%"
            stopColor="#8545E8"
            stopOpacity="0"
          />
        </radialGradient>

        {/* Mouse-following visibility mask */}
        <radialGradient
          ref={cursorMaskRef}
          id={cursorMaskId}
          gradientUnits="userSpaceOnUse"
          cx="600"
          cy="410"
          r="250"
        >
          <stop
            offset="0%"
            stopColor="white"
            stopOpacity="1"
          />

          <stop
            offset="40%"
            stopColor="white"
            stopOpacity=".85"
          />

          <stop
            offset="75%"
            stopColor="white"
            stopOpacity=".3"
          />

          <stop
            offset="100%"
            stopColor="white"
            stopOpacity="0"
          />
        </radialGradient>

        <mask
          id={hoverMaskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="1200"
          height="820"
        >
          <rect
            width="1200"
            height="820"
            fill={`url(#${cursorMaskId})`}
          />
        </mask>

        {/* Brighter intersection glow on hover */}
        <radialGradient id={hoverNodeId}>
          <stop
            offset="0%"
            stopColor="#FFFFFF"
            stopOpacity="1"
          />

          <stop
            offset="12%"
            stopColor="#E4C6FF"
            stopOpacity="1"
          />

          <stop
            offset="30%"
            stopColor="#B579FF"
            stopOpacity=".8"
          />

          <stop
            offset="60%"
            stopColor="#9345FF"
            stopOpacity=".3"
          />

          <stop
            offset="100%"
            stopColor="#9345FF"
            stopOpacity="0"
          />
        </radialGradient>
      </defs>

      {/* ======================================
          NORMAL NETWORK
      ====================================== */}

      <g mask={`url(#${maskId}-network)`}>
        {/* Permanent thin lines */}
        <path
          d={NETWORK_PATH}
          fill="none"
          stroke={`url(#${lineId})`}
          strokeWidth=".65"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Moving shining light */}
        <path
          d={NETWORK_PATH}
          fill="none"
          stroke={`url(#${shineId})`}
          strokeWidth=".75"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          opacity=".65"
        />

        {/* Animated intersection points */}
        {POINTS.map(([x, y], index) => {
          const duration = 3 + (index % 5) * 0.8
          const delay = -(index % 7) * 0.7
          const radius = index % 4 === 0 ? 8 : 5.5

          return (
            <g key={`node-${index}`}>
              {/* Soft purple glow */}
              <circle
                cx={x}
                cy={y}
                r={radius}
                fill={`url(#${nodeId})`}
              >
                <animate
                  attributeName="opacity"
                  values=".25;.9;.25"
                  dur={`${duration}s`}
                  begin={`${delay}s`}
                  repeatCount="indefinite"
                />

                <animate
                  attributeName="r"
                  values={`${radius};${radius * 1.2};${radius}`}
                  dur={`${duration}s`}
                  begin={`${delay}s`}
                  repeatCount="indefinite"
                />
              </circle>

              {/* Tiny shining centre */}
              <circle
                cx={x}
                cy={y}
                r="1.25"
                fill="#D7AEFF"
              >
                <animate
                  attributeName="opacity"
                  values=".3;1;.3"
                  dur={`${duration}s`}
                  begin={`${delay}s`}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          )
        })}
      </g>

      {/* ======================================
          MOUSE HOVER SHINING EFFECT
      ====================================== */}

      <g
        ref={hoverGroupRef}
        style={{ opacity: 0 }}
        mask={`url(#${hoverMaskId})`}
        pointerEvents="none"
      >
        {/* Highlight nearby connections */}
        <path
          d={NETWORK_PATH}
          fill="none"
          stroke={`url(#${cursorGlowId})`}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Subtle glow around connections */}
        <path
          d={NETWORK_PATH}
          fill="none"
          stroke={`url(#${cursorGlowId})`}
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity=".15"
        />

        {/* Brighten nearby intersection points */}
        {POINTS.map(([x, y], index) => (
          <g key={`hover-node-${index}`}>
            <circle
              cx={x}
              cy={y}
              r="12"
              fill={`url(#${hoverNodeId})`}
            />

            <circle
              cx={x}
              cy={y}
              r="1.8"
              fill="#EBD6FF"
            />
          </g>
        ))}
      </g>
    </svg>
  )
}

// ==========================================
// BULWARK QUANTUM BACKGROUND
// ==========================================

function QuantumBackground() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none
        fixed inset-0
        z-0
        overflow-hidden
        bg-black
      "
    >
      {/* Subtle purple atmosphere */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              ellipse at 50% 50%,
              rgba(110, 55, 180, 0.025) 0%,
              transparent 70%
            )
          `,
        }}
      />

      {/* Interactive polygon network */}
      <div className="absolute inset-0 opacity-80 max-md:opacity-50">
        <QuantumNetwork />
      </div>

      {/* Keep landing text readable */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              ellipse at 50% 50%,
              rgba(0, 0, 0, 0.35) 0%,
              rgba(0, 0, 0, 0.15) 30%,
              transparent 65%
            )
          `,
        }}
      />

      {/* Fade top and bottom */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(
              180deg,
              rgba(0, 0, 0, 0.4) 0%,
              transparent 15%,
              transparent 85%,
              rgba(0, 0, 0, 0.4) 100%
            )
          `,
        }}
      />

      {/* Fade left and right */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(
              90deg,
              rgba(0, 0, 0, 0.2) 0%,
              transparent 12%,
              transparent 88%,
              rgba(0, 0, 0, 0.2) 100%
            )
          `,
        }}
      />
    </div>
  )
}

export default QuantumBackground
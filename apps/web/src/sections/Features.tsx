import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Vault,
  ArrowUpRight,
  Check,
  Activity,
  Fingerprint,
} from 'lucide-react'

const cards = [
  {
    number: '01',
    category: 'ACCOUNT ANALYSIS',
    title: 'Readiness Scanner',
    description:
      'Inspect your Stellar account for post-quantum readiness.',
    icon: ScanLine,
    color: '#B7A8FF',
    background: '#242034',
    metric: '72',
    unit: '/ 100',
    status: 'Scan completed',
    progress: 72,
    light: false,
  },
  {
    number: '02',
    category: 'AUTHORIZATION',
    title: 'Bypass Auditor',
    description:
      'Identify authorization paths that bypass protection.',
    icon: ShieldAlert,
    color: '#B7A8FF',
    background: '#302744',
    metric: '40',
    unit: 'risk pts',
    status: 'Risk identified',
    progress: 40,
    light: false,
  },
  {
    number: '03',
    category: 'POST-QUANTUM',
    title: 'ML-DSA Keys',
    description:
      'Prepare post-quantum keys locally in your browser.',
    icon: KeyRound,
    color: '#B7A8FF',
    background: '#211C33',
    metric: 'ML-DSA',
    unit: '',
    status: 'Local key generation',
    progress: 100,
    light: false,
  },
  {
    number: '04',
    category: 'ACCOUNT PROTECTION',
    title: 'Guard Vault',
    description:
      'Progress through canary-gated hybrid authorization.',
    icon: Vault,
    color: '#6D56D2',
    background: '#EDE8FF',
    metric: 'HYBRID',
    unit: '',
    status: 'Protection phase',
    progress: 75,
    light: true,
  },
  {
    number: '05',
    category: 'SECURITY EVIDENCE',
    title: 'Protection Verification',
    description:
      'Verify that account authorization follows the intended policy.',
    icon: ShieldCheck,
    color: '#6D56D2',
    background: '#F5F3ED',
    metric: 'CANARY',
    unit: '',
    status: 'Verification stage',
    progress: 100,
    light: true,
  },
]

function AgentEvaluationDeck() {
  const reducedMotion = useReducedMotion()
  const [isHovered, setIsHovered] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (reducedMotion || isHovered) return

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % cards.length)
    }, 6000)

    return () => window.clearInterval(timer)
  }, [reducedMotion, isHovered])

  return (
    <section
      className="bw-evaluation"
      aria-labelledby="bw-evaluation-title"
    >
      <div className="bw-evaluation__inner">
        {/* LEFT SIDE — BULWARK HEADER */}

        <motion.div
          className="bw-evaluation__header"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 24 }
          }
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <div className="bw-evaluation__eyebrow">
            <span className="bw-evaluation__eyebrow-icon">
              <Fingerprint size={16} strokeWidth={1.8} />
            </span>

            <span>THE BULWARK TOOLKIT</span>
          </div>

          <h2
            id="bw-evaluation-title"
            className="bw-evaluation__title"
          >
            Don't just add a
            <span>post-quantum key.</span>
            Prove it protects you.
          </h2>

          <p className="bw-evaluation__description">
            Analyze your Stellar account, uncover authorization
            bypasses, and prepare for post-quantum protection
            with Bulwark's readiness tools and Guard Vault.
          </p>

          <div className="bw-evaluation__features">
            <div className="bw-evaluation__feature">
              <span className="bw-evaluation__feature-icon">
                <ScanLine size={18} strokeWidth={1.8} />
              </span>

              <span>Account readiness scanning</span>
            </div>

            <div className="bw-evaluation__feature">
              <span className="bw-evaluation__feature-icon">
                <ShieldAlert size={18} strokeWidth={1.8} />
              </span>

              <span>Authorization bypass auditing</span>
            </div>

            <div className="bw-evaluation__feature">
              <span className="bw-evaluation__feature-icon">
                <Vault size={18} strokeWidth={1.8} />
              </span>

              <span>Canary-gated hybrid protection</span>
            </div>
          </div>

          <div className="bw-evaluation__signature">
            <span className="bw-evaluation__signature-line" />
            <span>Security beyond the quantum horizon.</span>
          </div>
        </motion.div>

        {/* RIGHT SIDE — ROTATING BULWARK CARDS */}

        <div
          className={`bw-deck ${
            isHovered ? 'bw-deck--paused' : ''
          }`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="bw-deck__ambient" />
          <div className="bw-deck__glow" />

          <div className="bw-deck__scene">
            <div
              className={`bw-deck__rotor ${
                reducedMotion ? 'bw-deck__rotor--static' : ''
              }`}
            >
              {cards.map((card, index) => {
                const Icon = card.icon
                const angle = index * (360 / cards.length)

                return (
                  <article
                    key={card.number}
                    className={`bw-card ${
                      card.light ? 'bw-card--light' : ''
                    }`}
                    style={
                      {
                        '--card-angle': `${angle}deg`,
                        '--card-accent': card.color,
                        '--card-background': card.background,
                        '--card-index': index,
                        '--progress': `${card.progress}%`,
                      } as CSSProperties
                    }
                  >
                    <div className="bw-card__shine" />
                    <div className="bw-card__scan" />

                    {/* CARD HEADER */}

                    <div className="bw-card__header">
                      <div className="bw-card__icon">
                        <Icon size={25} strokeWidth={1.7} />
                      </div>

                      <span className="bw-card__number">
                        {card.number} / 05
                      </span>
                    </div>

                    {/* CARD CONTENT */}

                    <div className="bw-card__content">
                      <div className="bw-card__category">
                        <span className="bw-card__dot" />
                        {card.category}
                      </div>

                      <h3 className="bw-card__title">
                        {card.title}
                      </h3>

                      <p className="bw-card__description">
                        {card.description}
                      </p>
                    </div>

                    {/* SECURITY METRIC */}

                    <div className="bw-card__data">
                      <div className="bw-card__metric">
                        <span>{card.metric}</span>

                        {card.unit && (
                          <span className="bw-card__metric-unit">
                            {card.unit}
                          </span>
                        )}
                      </div>

                      <div className="bw-card__progress">
                        <div className="bw-card__progress-fill" />
                      </div>
                    </div>

                    {/* CARD FOOTER */}

                    <div className="bw-card__footer">
                      <div className="bw-card__status">
                        <span className="bw-card__check">
                          <Check size={11} strokeWidth={3} />
                        </span>

                        {card.status}
                      </div>

                      <ArrowUpRight
                        size={16}
                        className="bw-card__arrow"
                      />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          {/* TOOLKIT INDICATOR */}

          <div className="bw-deck__caption">
            <span className="bw-deck__live-dot" />

            <Activity size={14} />

            <span>Bulwark security preview</span>
          </div>

          <div className="bw-deck__pagination" aria-hidden="true">
            {cards.map((card, index) => (
              <span
                key={card.number}
                className={`bw-deck__pagination-dot ${
                  index === activeIndex
                    ? 'bw-deck__pagination-dot--active'
                    : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <style>{`
        /* ========================================
           MAIN SECTION
        ======================================== */

        .bw-evaluation {
          position: relative;
          width: 100%;
          padding: 64px 24px;
          overflow: hidden;
          box-sizing: border-box;
        }

        .bw-evaluation__inner {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          align-items: center;
          gap: 32px;

          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
        }

        /* ========================================
           LEFT SECTION HEADER
        ======================================== */

        .bw-evaluation__header {
          position: relative;
          z-index: 2;

          display: flex;
          flex-direction: column;
          align-items: flex-start;

          max-width: 560px;
          padding: 16px 0;
        }

        .bw-evaluation__eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 9px;

          padding: 8px 13px;
          border: 1px solid rgba(91, 79, 214, 0.22);
          border-radius: 100px;

          background: rgba(91, 79, 214, 0.07);
          color: #5B4FD6;

          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          line-height: 1.2;
        }

        .bw-evaluation__eyebrow-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .bw-evaluation__title {
          margin: 24px 0 0;

          font-size: clamp(36px, 4.2vw, 60px);
          font-weight: 700;
          letter-spacing: -0.055em;
          line-height: 1.08;

          color: inherit;
        }

        .bw-evaluation__title span {
          display: block;
          color: #5B4FD6;
        }

        .bw-evaluation__description {
          max-width: 470px;
          margin: 20px 0 0;

          color: inherit;
          opacity: 0.74;

          font-size: 16px;
          font-weight: 400;
          line-height: 1.75;
        }

        /* ========================================
           FEATURE LIST
        ======================================== */

        .bw-evaluation__features {
          display: flex;
          flex-direction: column;
          gap: 12px;

          margin-top: 26px;
        }

        .bw-evaluation__feature {
          display: flex;
          align-items: center;
          gap: 12px;

          font-size: 14px;
          font-weight: 500;
          line-height: 1.4;
        }

        .bw-evaluation__feature-icon {
          display: flex;
          align-items: center;
          justify-content: center;

          width: 36px;
          height: 36px;
          flex-shrink: 0;

          border-radius: 10px;
          color: #5B4FD6;

          background: rgba(91, 79, 214, 0.08);
          border: 1px solid rgba(91, 79, 214, 0.18);
        }

        .bw-evaluation__signature {
          display: flex;
          align-items: center;
          gap: 12px;

          margin-top: 26px;

          color: #5B4FD6;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.01em;
        }

        .bw-evaluation__signature-line {
          width: 32px;
          height: 2px;
          flex-shrink: 0;

          border-radius: 10px;
          background: #5B4FD6;
        }

        /* ========================================
           RIGHT SIDE — COMPACT CARD DECK
        ======================================== */

        .bw-deck {
          --card-width: clamp(210px, 20vw, 265px);
          --card-height: clamp(300px, 26vw, 350px);
          --orbit-radius: clamp(150px, 15vw, 200px);

          position: relative;
          width: 100%;
          min-width: 0;

          isolation: isolate;
          overflow: hidden;
        }

        .bw-deck__ambient {
          position: absolute;
          inset: 0;
          z-index: -2;
          pointer-events: none;

          background: radial-gradient(
            ellipse at 50% 48%,
            rgba(91, 79, 214, 0.17),
            transparent 68%
          );
        }

        .bw-deck__glow {
          position: absolute;
          left: 50%;
          bottom: 35px;

          width: 65%;
          height: 55px;

          transform: translateX(-50%);
          border-radius: 50%;

          background: rgba(91, 79, 214, 0.25);
          filter: blur(35px);

          z-index: -1;
          pointer-events: none;

          animation: bw-deck-glow 5s ease-in-out infinite;
        }

        @keyframes bw-deck-glow {
          0%, 100% {
            opacity: 0.45;
          }

          50% {
            opacity: 1;
          }
        }

        /* ========================================
           3D CAROUSEL
        ======================================== */

        .bw-deck__scene {
          position: relative;
          width: 100%;
          height: calc(var(--card-height) + 100px);

          perspective: 1400px;
          perspective-origin: 50% 45%;
        }

        .bw-deck__rotor {
          position: absolute;
          left: 50%;
          top: 50%;

          width: var(--card-width);
          height: var(--card-height);

          margin-left: calc(var(--card-width) / -2);
          margin-top: calc(var(--card-height) / -2);

          transform-style: preserve-3d;
          animation: bw-carousel 30s linear infinite;

          will-change: transform;
        }

        @keyframes bw-carousel {
          from {
            transform: rotateY(-12deg);
          }

          to {
            transform: rotateY(-372deg);
          }
        }

        .bw-deck__rotor--static {
          animation: none;
          transform: rotateY(0deg);
        }

        /* ========================================
           PAUSE ON HOVER
        ======================================== */

        .bw-deck--paused .bw-deck__rotor,
        .bw-deck--paused .bw-deck__glow,
        .bw-deck--paused .bw-card__shine,
        .bw-deck--paused .bw-card__scan,
        .bw-deck--paused .bw-card__dot,
        .bw-deck--paused .bw-deck__live-dot {
          animation-play-state: paused;
        }

        /* ========================================
           CARD DESIGN
        ======================================== */

        .bw-card {
          position: absolute;
          inset: 0;

          display: flex;
          flex-direction: column;

          width: 100%;
          height: 100%;
          padding: 20px;

          box-sizing: border-box;
          overflow: hidden;

          border-radius: 22px;
          color: #F5F3ED;

          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.08),
              transparent 55%
            ),
            var(--card-background);

          border: 1px solid color-mix(
            in srgb,
            var(--card-accent) 55%,
            transparent
          );

          box-shadow:
            0 18px 45px rgba(17, 19, 26, 0.25),
            0 0 20px color-mix(
              in srgb,
              var(--card-accent) 15%,
              transparent
            ),
            inset 0 1px 0 rgba(255, 255, 255, 0.15);

          transform:
            rotateY(var(--card-angle))
            translateZ(var(--orbit-radius));

          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .bw-card--light {
          color: #14181F;
          border-color: rgba(91, 79, 214, 0.35);

          box-shadow:
            0 18px 45px rgba(32, 35, 43, 0.18),
            0 0 20px rgba(91, 79, 214, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }

        /* ========================================
           ANIMATED CARD LIGHTING
        ======================================== */

        .bw-card__shine {
          position: absolute;
          inset: 0;
          pointer-events: none;

          background: radial-gradient(
            ellipse at 0% 0%,
            color-mix(
              in srgb,
              var(--card-accent) 22%,
              transparent
            ),
            transparent 65%
          );

          animation: bw-card-shine 6s ease-in-out infinite;
        }

        @keyframes bw-card-shine {
          0%, 100% {
            opacity: 0.5;
          }

          50% {
            opacity: 1;
          }
        }

        .bw-card__scan {
          position: absolute;
          top: -30%;
          left: 0;

          width: 100%;
          height: 25%;

          pointer-events: none;

          background: linear-gradient(
            to bottom,
            transparent,
            color-mix(
              in srgb,
              var(--card-accent) 8%,
              transparent
            ),
            color-mix(
              in srgb,
              var(--card-accent) 20%,
              transparent
            )
          );

          border-bottom: 1px solid color-mix(
            in srgb,
            var(--card-accent) 40%,
            transparent
          );

          animation: bw-card-scan 5s linear infinite;
          animation-delay: calc(var(--card-index) * -1s);
        }

        @keyframes bw-card-scan {
          0% {
            top: -30%;
            opacity: 0;
          }

          10% {
            opacity: 1;
          }

          85% {
            opacity: 1;
          }

          100% {
            top: 110%;
            opacity: 0;
          }
        }

        /* ========================================
           CARD HEADER
        ======================================== */

        .bw-card__header,
        .bw-card__content,
        .bw-card__data,
        .bw-card__footer {
          position: relative;
          z-index: 1;
        }

        .bw-card__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .bw-card__icon {
          display: flex;
          align-items: center;
          justify-content: center;

          width: 46px;
          height: 46px;
          flex-shrink: 0;

          border-radius: 13px;
          color: var(--card-accent);

          background: color-mix(
            in srgb,
            var(--card-accent) 15%,
            transparent
          );

          border: 1px solid color-mix(
            in srgb,
            var(--card-accent) 35%,
            transparent
          );

          box-shadow: 0 0 15px color-mix(
            in srgb,
            var(--card-accent) 15%,
            transparent
          );
        }

        .bw-card__number {
          font-family: monospace;
          font-size: 10px;
          letter-spacing: 0.06em;
          opacity: 0.65;
        }

        /* ========================================
           CARD CONTENT
        ======================================== */

        .bw-card__content {
          margin-top: 18px;
        }

        .bw-card__category {
          display: flex;
          align-items: center;
          gap: 6px;

          color: var(--card-accent);

          font-family: monospace;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.07em;
        }

        .bw-card__dot {
          width: 6px;
          height: 6px;
          flex-shrink: 0;

          border-radius: 50%;
          background: var(--card-accent);
          box-shadow: 0 0 8px var(--card-accent);

          animation: bw-pulse 2s ease-in-out infinite;
        }

        .bw-card__title {
          margin: 9px 0 0;

          font-size: clamp(22px, 2vw, 27px);
          font-weight: 650;
          line-height: 1.1;
          letter-spacing: -0.045em;

          color: inherit;
        }

        .bw-card__description {
          margin: 9px 0 0;

          font-size: 13px;
          line-height: 1.5;
          opacity: 0.76;

          color: inherit;
        }

        /* ========================================
           SECURITY METRICS
        ======================================== */

        .bw-card__data {
          margin-top: auto;
          padding-top: 12px;
        }

        .bw-card__metric {
          display: flex;
          align-items: baseline;
          gap: 5px;

          color: var(--card-accent);

          font-family: monospace;
          font-size: 26px;
          font-weight: 700;
          letter-spacing: -0.05em;
          line-height: 1.1;
        }

        .bw-card__metric-unit {
          font-size: 13px;
          opacity: 0.7;
        }

        .bw-card__progress {
          position: relative;

          width: 100%;
          height: 4px;
          margin-top: 9px;

          overflow: hidden;
          border-radius: 20px;

          background: color-mix(
            in srgb,
            var(--card-accent) 18%,
            transparent
          );
        }

        .bw-card__progress-fill {
          width: var(--progress);
          height: 100%;

          border-radius: inherit;
          background: var(--card-accent);
          box-shadow: 0 0 10px var(--card-accent);
        }

        /* ========================================
           CARD FOOTER
        ======================================== */

        .bw-card__footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;

          margin-top: 12px;
          padding-top: 10px;

          border-top: 1px solid color-mix(
            in srgb,
            var(--card-accent) 25%,
            transparent
          );
        }

        .bw-card__status {
          display: flex;
          align-items: center;
          gap: 7px;

          font-size: 11px;
          font-weight: 500;
        }

        .bw-card__check {
          display: flex;
          align-items: center;
          justify-content: center;

          width: 18px;
          height: 18px;
          flex-shrink: 0;

          border-radius: 50%;
          background: var(--card-accent);
          color: #FFFFFF;
        }

        .bw-card__arrow {
          color: var(--card-accent);
        }

        /* ========================================
           TOOLKIT CAPTION
        ======================================== */

        .bw-deck__caption {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;

          margin: 0 0 12px;

          color: #5B4FD6;

          font-family: monospace;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .bw-deck__live-dot {
          width: 7px;
          height: 7px;

          border-radius: 50%;
          background: #5B4FD6;
          box-shadow: 0 0 10px rgba(91, 79, 214, 0.5);

          animation: bw-pulse 2s ease-in-out infinite;
        }

        .bw-deck__pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;

          margin-bottom: 16px;
        }

        .bw-deck__pagination-dot {
          width: 6px;
          height: 6px;
          border-radius: 20px;

          background: rgba(91, 79, 214, 0.25);
          transition: width 0.3s ease, background 0.3s ease;
        }

        .bw-deck__pagination-dot--active {
          width: 20px;
          background: #5B4FD6;
        }

        @keyframes bw-pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }

          50% {
            opacity: 0.55;
            transform: scale(1.2);
          }
        }

        /* ========================================
           TABLET
        ======================================== */

        @media (max-width: 900px) {
          .bw-evaluation {
            padding: 48px 20px;
          }

          .bw-evaluation__inner {
            gap: 20px;
          }

          .bw-evaluation__title {
            font-size: 38px;
          }

          .bw-evaluation__description {
            font-size: 14px;
          }

          .bw-deck {
            --card-width: 210px;
            --card-height: 310px;
            --orbit-radius: 150px;
          }

          .bw-card {
            padding: 16px;
          }

          .bw-card__title {
            font-size: 22px;
          }
        }

        /* ========================================
           MOBILE
        ======================================== */

        @media (max-width: 700px) {
          .bw-evaluation {
            padding: 36px 18px;
          }

          .bw-evaluation__inner {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .bw-evaluation__header {
            max-width: 100%;
            padding: 0;
          }

          .bw-evaluation__title {
            font-size: clamp(34px, 8vw, 48px);
            margin-top: 18px;
          }

          .bw-evaluation__description {
            margin-top: 15px;
            font-size: 14px;
          }

          .bw-evaluation__features {
            margin-top: 20px;
            gap: 9px;
          }

          .bw-evaluation__signature {
            margin-top: 18px;
          }

          .bw-deck {
            --card-width: 220px;
            --card-height: 315px;
            --orbit-radius: 160px;

            max-width: 480px;
            margin: 0 auto;
          }

          .bw-deck__scene {
            height: calc(var(--card-height) + 70px);
            perspective: 1200px;
          }

          .bw-card__icon {
            width: 42px;
            height: 42px;
            border-radius: 12px;
          }

          .bw-card__content {
            margin-top: 14px;
          }

          .bw-card__metric {
            font-size: 24px;
          }
        }

        @media (max-width: 380px) {
          .bw-deck {
            --card-width: 200px;
            --card-height: 300px;
            --orbit-radius: 140px;
          }

          .bw-card {
            padding: 14px;
          }

          .bw-card__title {
            font-size: 20px;
          }

          .bw-card__description {
            font-size: 12px;
          }

          .bw-card__category {
            font-size: 8px;
          }

          .bw-card__status {
            font-size: 10px;
          }
        }

        /* ========================================
           REDUCED MOTION
        ======================================== */

        @media (prefers-reduced-motion: reduce) {
          .bw-deck__rotor,
          .bw-deck__glow,
          .bw-card__shine,
          .bw-card__scan,
          .bw-card__dot,
          .bw-deck__live-dot {
            animation: none;
          }

          .bw-deck__rotor {
            transform: rotateY(0deg);
          }

          .bw-card__scan {
            display: none;
          }

          .bw-deck__pagination-dot {
            transition: none;
          }
        }
      `}</style>
    </section>
  )
}

export default AgentEvaluationDeck
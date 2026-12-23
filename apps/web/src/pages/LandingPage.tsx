
import { useEffect, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'
import { ChevronUp } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import Navbar from '../components/Navbar'
import QuantumBackground from '../components/QuantumBackground'
import HowItWorksPopup from '../sections/HowItWorks'
import Hero from '../sections/Hero'
import Problem from '../sections/Problem'
import Platform from '../sections/Features'
import Security from '../sections/Security'
import Limitations from '../sections/Limitations'
import FAQ from '../sections/FAQ'
import Footer from '../components/Footer'

const INTRO_SEEN_KEY = 'bulwark-how-it-works-seen'

function LandingPage() {
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()

  const [showScrollTop, setShowScrollTop] = useState(false)

  const [howItWorksOpen, setHowItWorksOpen] = useState(() => {
    try {
      return localStorage.getItem(INTRO_SEEN_KEY) !== 'true'
    } catch {
      return true
    }
  })

  // ==========================================
  // SCROLL TO TOP
  // ==========================================

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500)
    }

    handleScroll()

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    })

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'instant' : 'smooth',
    })
  }

  // ==========================================
  // HOW IT WORKS POPUP
  // ==========================================

  const openHowItWorks = () => {
    setHowItWorksOpen(true)
  }

  const closeHowItWorks = () => {
    setHowItWorksOpen(false)

    try {
      localStorage.setItem(INTRO_SEEN_KEY, 'true')
    } catch {
      // Popup can still close without storage.
    }
  }

  return (
    <div
      data-theme="dark"
      className="relative isolate min-h-screen bg-[#0E1116] text-[var(--ink)]"
    >

      {/* Fixed animated background */}
      <QuantumBackground />

      {/* Sticky navigation */}
      <div className="relative z-40">
        <Navbar onHowItWorksClick={openHowItWorks} />
      </div>

      {/* Main content */}
      <main className="relative z-10">
        <Hero
          onHowItWorksClick={openHowItWorks}
          onScanClick={(address) => navigate(`/dashboard/scanner?address=${address}`)}
        />

        <Problem />

        <Platform />

        <Security />

        <Limitations />

        <FAQ />
      </main>

      {/* ======================================
          FOOTER
      ====================================== */}

      <div className="relative z-10">
        <Footer />
      </div>

      {/* ======================================
          FLOATING SCROLL TO TOP
      ====================================== */}

      <AnimatePresence>
        {showScrollTop && !howItWorksOpen && (
          <motion.button
            type="button"
            aria-label="Scroll to top"
            title="Back to top"
            onClick={scrollToTop}
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 20, scale: 0.9 }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: reduceMotion ? 0 : 12,
              scale: reduceMotion ? 1 : 0.9,
            }}
            whileHover={
              reduceMotion
                ? undefined
                : { y: -4, scale: 1.06 }
            }
            whileTap={{ scale: 0.94 }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
              ease: [0.2, 0.7, 0.2, 1],
            }}
            className="
              fixed bottom-6 right-5 z-50
              flex h-12 w-12 items-center justify-center
              rounded-2xl
              border border-[#9A83FF]/30
              bg-[#1A1926]/90
              text-[#E2D8FF]
              shadow-[0_0_24px_rgba(118,85,232,0.18)]
              backdrop-blur-xl
              transition-colors duration-300
              hover:border-[#B69AFF]/60
              hover:bg-[#29233F]
              hover:text-white
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-[#B69AFF]
              sm:bottom-8 sm:right-8
              sm:h-14 sm:w-14
            "
          >
            <ChevronUp size={24} strokeWidth={1.8} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* First-visit introduction */}
      <HowItWorksPopup
        isOpen={howItWorksOpen}
        onClose={closeHowItWorks}
      />
    </div>
  )
}

export default LandingPage

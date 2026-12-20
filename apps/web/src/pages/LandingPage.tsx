
import { useState } from 'react'

import Navbar from '../components/Navbar'
import QuantumBackground from '../components/QuantumBackground'
import HowItWorksPopup from '../sections/HowItWorks'
import Hero from '../sections/Hero'
import Problem from '../sections/Problem'
import Platform from '../sections/Features'
import Security from '../sections/Security'

const INTRO_SEEN_KEY = 'bulwark-how-it-works-seen'

function LandingPage() {
  const [howItWorksOpen, setHowItWorksOpen] = useState(() => {
    try {
      return localStorage.getItem(INTRO_SEEN_KEY) !== 'true'
    } catch {
      return true
    }
  })

  const openHowItWorks = () => {
    setHowItWorksOpen(true)
  }

  const closeHowItWorks = () => {
    setHowItWorksOpen(false)

    try {
      localStorage.setItem(INTRO_SEEN_KEY, 'true')
    } catch {
      // The popup can still close if storage is unavailable.
    }
  }

  return (
    <div className="relative isolate min-h-screen bg-[#0E1116]">
      {/* Fixed animation across the entire landing page */}
      <QuantumBackground />

      {/* Sticky navigation */}
      <div className="relative z-40">
        <Navbar onHowItWorksClick={openHowItWorks} />
      </div>

      {/* Scrollable content */}
      <main className="relative z-10">
        <Hero onHowItWorksClick={openHowItWorks} />

        <Problem />

        <Platform />

        <Security />
      </main>

      {/* First-visit introduction */}
      <HowItWorksPopup
        isOpen={howItWorksOpen}
        onClose={closeHowItWorks}
      />
    </div>
  )
}

export default LandingPage

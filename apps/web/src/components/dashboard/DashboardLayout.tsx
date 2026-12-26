import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

import DashboardSidebar from './DashboardSidebar'
import DashboardNavbar from './DashboardNavbar'
import TabGuide from './TabGuide'
import Loader from '../Loader'

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Changes when the person follows a wallet account switch, which rebuilds the page.
  const [account, setAccount] = useState(0)
  useEffect(() => {
    const switched = () => setAccount((n) => n + 1)
    window.addEventListener('bulwark-switch', switched)
    return () => window.removeEventListener('bulwark-switch', switched)
  }, [])

  const location = useLocation()
  const reduceMotion = useReducedMotion()

  return (
    <div
      className="
        relative
        min-h-screen
        bg-[var(--bg)]
        text-[var(--ink)]
        font-[var(--font-body)]
      "
    >
      {/* Background atmosphere */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none
          fixed inset-0
          overflow-hidden
        "
      >
        <div
          className="
            absolute
            -top-40
            left-[25%]
            h-[400px]
            w-[600px]
            rounded-full
            bg-[var(--pq)]
            opacity-[0.06]
            blur-[120px]
          "
        />
      </div>

      {/* Sidebar */}
      <DashboardSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main workspace */}
      <div
        className="
          relative
          min-h-screen
          lg:pl-[272px]
        "
      >
        {/* Sticky navbar */}
        <div
          className="
            sticky top-0 z-30 bg-[var(--bg)]
            px-4 pt-4
            sm:px-6 sm:pt-5
            lg:px-6
            xl:px-8
          "
        >
          <DashboardNavbar
            onMenuClick={() => setSidebarOpen(true)}
          />
        </div>

        {/* Dashboard content */}
        <main
          className="
            relative
            mx-auto
            w-full
            max-w-[1600px]
            px-4 py-6
            sm:px-6 sm:py-8
            lg:px-6
            xl:px-8
          "
        >
          <TabGuide />
          <AnimatePresence mode="wait">
            <motion.div
              key={`${location.pathname}:${account}`}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 10,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: reduceMotion ? 0 : -6,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.22,
                ease: [0.2, 0.7, 0.2, 1],
              }}
            >
              <Suspense fallback={<Loader variant="splash-inline" />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout

import { useLocation } from 'react-router-dom'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  LayoutDashboard,
  ScanSearch,
  ShieldCheck,
  LockKeyhole,
  History,
  Menu,
  Wallet,
  ChevronRight,
} from 'lucide-react'

type DashboardNavbarProps = {
  onMenuClick: () => void
}

// ==========================================
// PAGE DETAILS
// ==========================================

const pageDetails = {
  '/dashboard': {
    title: 'Overview',
    icon: LayoutDashboard,
  },

  '/dashboard/scanner': {
    title: 'Readiness Scanner',
    icon: ScanSearch,
  },

  '/dashboard/auditor': {
    title: 'Bypass Auditor',
    icon: ShieldCheck,
  },

  '/dashboard/vault': {
    title: 'Guard Vault',
    icon: LockKeyhole,
  },

  '/dashboard/activity': {
    title: 'Activity',
    icon: History,
  },
}

// ==========================================
// DASHBOARD NAVBAR
// ==========================================

function DashboardNavbar({
  onMenuClick,
}: DashboardNavbarProps) {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()

  const page =
    pageDetails[pathname as keyof typeof pageDetails] ??
    pageDetails['/dashboard']

  const PageIcon = page.icon

  return (
    <motion.header
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: -12,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.35,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="
        relative z-20
        flex min-h-[76px]
        items-center justify-between
        gap-3
        rounded-2xl
        bg-[var(--surface)]
        px-4 py-3
        shadow-[var(--shadow-1)]
        sm:min-h-[84px]
        sm:px-6
      "
    >
      {/* LEFT SECTION */}
      <div className="flex min-w-0 items-center gap-3">

        {/* Mobile menu */}
        <motion.button
          type="button"
          onClick={onMenuClick}
          aria-label="Open dashboard menu"
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            bg-[var(--surface-2)]
            text-[var(--ink)]
            transition-colors duration-200
            hover:bg-[var(--pq)]/10
            hover:text-[var(--pq)]
            lg:hidden
          "
        >
          <Menu size={20} strokeWidth={1.8} />
        </motion.button>

        {/* Animated page icon */}
        <div
          className="
            relative hidden
            h-12 w-12 shrink-0
            items-center justify-center
            overflow-hidden rounded-2xl
            bg-[var(--pq)]/10
            text-[var(--pq)]
            sm:flex
          "
        >
          <div
            className="
              pointer-events-none absolute
              inset-0
              bg-gradient-to-br
              from-[var(--pq)]/15
              to-transparent
            "
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={page.title}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      scale: 0.75,
                      rotate: -12,
                    }
              }
              animate={{
                opacity: 1,
                scale: 1,
                rotate: 0,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      scale: 0.75,
                      rotate: 12,
                    }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.18,
              }}
              className="relative flex items-center justify-center"
            >
              <PageIcon size={23} strokeWidth={1.7} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Page information */}
        <div className="min-w-0">
          <div
            className="
              mb-0.5
              flex items-center gap-1.5
              text-[10px] font-medium
              uppercase tracking-[0.15em]
              text-[var(--ink-3)]
              sm:text-[11px]
            "
          >
            <span>Workspace</span>

            <ChevronRight
              size={12}
              strokeWidth={1.8}
              className="hidden sm:block"
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.h1
              key={page.title}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 5,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -5,
                    }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.18,
              }}
              className="
                truncate
                text-lg font-semibold
                tracking-tight
                text-[var(--ink)]
                sm:text-xl
              "
            >
              {page.title}
            </motion.h1>
          </AnimatePresence>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex shrink-0 items-center gap-3">

        {/* Network status */}
        <div
          className="
            hidden items-center gap-2.5
            rounded-full
            bg-[var(--surface-2)]
            px-3.5 py-2
            md:flex
          "
        >
          <span className="relative flex h-2 w-2">
            {!reduceMotion && (
              <motion.span
                className="
                  absolute inset-0
                  rounded-full bg-[var(--pq)]
                "
                animate={{
                  scale: [1, 1.8, 1],
                  opacity: [0.35, 0, 0.35],
                }}
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            )}

            <span
              className="
                relative h-2 w-2
                rounded-full bg-[var(--pq)]
              "
            />
          </span>

          <span
            className="
              text-xs font-medium
              text-[var(--ink-2)]
            "
          >
            Testnet
          </span>
        </div>

        {/* Desktop divider */}
        <div
          aria-hidden="true"
          className="
            hidden h-7 w-px
            bg-[var(--surface-2)]
            md:block
          "
        />

        {/* Wallet connection */}
        <button
          type="button"
          disabled
          aria-label="Connect wallet — coming soon"
          title="Wallet connection coming soon"
          className="
            flex h-11 items-center
            justify-center gap-2.5
            rounded-xl
            bg-[var(--pq)]
            px-3.5
            text-sm font-semibold
            text-white
            shadow-sm
            disabled:cursor-not-allowed
            sm:px-5
          "
        >
          <Wallet size={18} strokeWidth={1.8} />

          <span className="hidden sm:inline">
            Connect wallet
          </span>
        </button>
      </div>
    </motion.header>
  )
}

export default DashboardNavbar

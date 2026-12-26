
import { NavLink } from 'react-router-dom'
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
  BookOpen,
  Globe,
  ArrowLeft,
  X,
  ChevronRight,
} from 'lucide-react'

type DashboardSidebarProps = {
  isOpen: boolean
  onClose: () => void
}

// ==========================================
// NAVIGATION
// ==========================================

const navigation = [
  {
    label: 'Overview',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Readiness Scanner',
    path: '/dashboard/scanner',
    icon: ScanSearch,
  },
  {
    label: 'Bypass Auditor',
    path: '/dashboard/auditor',
    icon: ShieldCheck,
  },
  {
    label: 'Protect account',
    path: '/dashboard/protect',
    icon: LockKeyhole,
  },
  {
    label: 'Guard Vault',
    path: '/dashboard/vault',
    icon: LockKeyhole,
  },
  {
    label: 'Activity',
    path: '/dashboard/activity',
    icon: History,
  },
  {
    label: 'Documentation',
    path: '/docs',
    icon: BookOpen,
  },
]

// ==========================================
// SIDEBAR CONTENT
// ==========================================

function SidebarContent({
  onClose,
}: {
  onClose: () => void
}) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="flex min-h-full flex-col">

      {/* BRAND */}
      <div
        className="
          flex items-center justify-between
          px-5 pb-6 pt-6
        "
      >
        <NavLink
          to="/"
          onClick={onClose}
          className="
            group flex items-center gap-3
          "
        >
          <motion.div
            whileHover={
              reduceMotion
                ? undefined
                : { rotate: -5, scale: 1.04 }
            }
            className="
              relative flex h-11 w-11
              shrink-0 items-center justify-center
              overflow-hidden rounded-xl
              bg-[#0E1116]
            "
          >
            <img src="/brand/bulwark-mark.svg" alt="" className="h-9 w-9 object-contain" />
          </motion.div>

          <div>
            <span
              className="
                block text-[23px]
                font-bold leading-none
                tracking-[-0.05em]
                text-[var(--ink)]
              "
            >
              Bulwark
            </span>

            <span
              className="
                mt-1.5 block
                text-[10px] font-medium
                uppercase tracking-[0.15em]
                text-[var(--ink-3)]
              "
            >
              Security Console
            </span>
          </div>
        </NavLink>

        {/* Mobile close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dashboard menu"
          className="
            flex h-9 w-9
            items-center justify-center
            rounded-xl
            text-[var(--ink-2)]
            transition-colors
            hover:bg-[var(--surface-2)]
            lg:hidden
          "
        >
          <X size={20} />
        </button>
      </div>

      {/* Divider */}
      <div
        className="
          mx-5 h-px
          bg-[var(--surface-2)]
        "
      />

      {/* Navigation heading */}
      <div className="px-6 pb-3 pt-6">
        <span
          className="
            text-[10px] font-semibold
            uppercase tracking-[0.2em]
            text-[var(--ink-3)]
          "
        >
          Workspace
        </span>
      </div>

      {/* NAVIGATION */}
      <nav
        aria-label="Dashboard navigation"
        className="flex flex-col gap-1 px-3"
      >
        {navigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/dashboard'}
              onClick={onClose}
              className={({ isActive }) => `
                group relative
                flex min-h-[48px]
                items-center gap-3
                overflow-hidden rounded-xl
                px-4 py-3
                text-[14px]
                transition-colors duration-200
                ${
                  isActive
                    ? 'font-semibold text-[var(--pq)]'
                    : 'font-medium text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
                }
              `}
            >
              {({ isActive }) => (
                <>
                  {/* Active background */}
                  {isActive && (
                    <motion.div
                      layoutId="bulwark-sidebar-active"
                      className="
                        absolute inset-0
                        rounded-xl
                        bg-[var(--pq)]/10
                      "
                      transition={{
                        duration: reduceMotion ? 0 : 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  )}

                  {/* Active accent */}
                  {isActive && (
                    <motion.div
                      layoutId="bulwark-sidebar-indicator"
                      className="
                        absolute left-0 top-1/2
                        h-6 w-[3px]
                        -translate-y-1/2
                        rounded-r-full
                        bg-[var(--pq)]
                      "
                      transition={{
                        duration: reduceMotion ? 0 : 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  )}

                  {/* Navigation icon */}
                  <Icon
                    size={20}
                    strokeWidth={isActive ? 2 : 1.7}
                    className="
                      relative z-10 shrink-0
                      transition-transform duration-200
                      group-hover:scale-105
                    "
                  />

                  {/* Navigation label */}
                  <span className="relative z-10 flex-1">
                    {item.label}
                  </span>

                  {/* Active arrow */}
                  {isActive && (
                    <ChevronRight
                      size={15}
                      strokeWidth={2}
                      className="
                        relative z-10
                        opacity-70
                      "
                    />
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Flexible space */}
      <div className="flex-1" />

      {/* NETWORK CARD */}
      <div className="px-4 pb-4 pt-8">
        <div
          className="
            relative overflow-hidden
            rounded-2xl
            bg-[var(--surface-2)]
            p-4
          "
        >
          {/* Subtle glow */}
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-8 -top-10
              h-24 w-24 rounded-full
              bg-[var(--pq)]/15 blur-2xl
            "
          />

          <div className="relative flex items-center gap-3">

            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl
                bg-[var(--pq)]/10
                text-[var(--pq)]
              "
            >
              <Globe
                size={20}
                strokeWidth={1.8}
              />
            </div>

            <div className="min-w-0">
              <p
                className="
                  text-sm font-semibold
                  text-[var(--ink)]
                "
              >
                Stellar Testnet
              </p>

              <p
                className="
                  mt-0.5 text-xs
                  text-[var(--ink-3)]
                "
              >
                Unaudited prototype
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BACK TO WEBSITE */}
      <div className="px-3 pb-4">
        <NavLink
          to="/"
          onClick={onClose}
          className="
            group flex items-center gap-3
            rounded-xl px-4 py-3
            text-sm font-medium
            text-[var(--ink-3)]
            transition-colors duration-200
            hover:bg-[var(--surface-2)]
            hover:text-[var(--ink)]
          "
        >
          <ArrowLeft
            size={18}
            strokeWidth={1.8}
            className="
              transition-transform duration-200
              group-hover:-translate-x-1
            "
          />

          Back to website
        </NavLink>
      </div>
    </div>
  )
}

// ==========================================
// DASHBOARD SIDEBAR
// ==========================================

function DashboardSidebar({
  isOpen,
  onClose,
}: DashboardSidebarProps) {
  const reduceMotion = useReducedMotion()

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside
        className="
          fixed bottom-5 left-5 top-5 z-40
          hidden w-[252px]
          overflow-y-auto rounded-[22px]
          bg-[var(--surface)]
          shadow-[var(--shadow-2)]
          lg:block
        "
      >
        <SidebarContent onClose={onClose} />
      </aside>

      {/* MOBILE SIDEBAR */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.2,
              }}
              onClick={onClose}
              className="
                fixed inset-0 z-50
                bg-black/60 backdrop-blur-sm
                lg:hidden
              "
            />

            {/* Drawer */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard navigation"
              initial={{
                x: reduceMotion ? 0 : '-110%',
                opacity: reduceMotion ? 1 : 0,
              }}
              animate={{
                x: 0,
                opacity: 1,
              }}
              exit={{
                x: reduceMotion ? 0 : '-110%',
                opacity: reduceMotion ? 1 : 0,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="
                fixed bottom-3 left-3 top-3 z-50
                w-[min(280px,calc(100vw-24px))]
                overflow-y-auto rounded-[22px]
                bg-[var(--surface)]
                shadow-[var(--shadow-2)]
                lg:hidden
              "
            >
              <SidebarContent onClose={onClose} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default DashboardSidebar

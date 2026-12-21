import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import bulwarklogo from './imges/blulogo.png'

type NavbarProps = {
  onHowItWorksClick: () => void
}

type NavLink = {
  label: string
  id: string
  href?: string
  action?: boolean
}

const navLinks: NavLink[] = [
  { label: 'Platform', href: '#features', id: 'features' },
  { label: 'How it works', id: 'how-it-works', action: true },
  { label: 'Security', href: '#security', id: 'security' },
]

const ease = [0.2, 0.7, 0.2, 1] as const

function Navbar({ onHowItWorksClick }: NavbarProps) {
  const reduceMotion = useReducedMotion()

  const [activeSection, setActiveSection] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const updateNavbar = () => {
      setScrolled(window.scrollY > 40)

      const sections = navLinks
        .filter((link) => !link.action)
        .map((link) => document.getElementById(link.id))
        .filter((section): section is HTMLElement => section !== null)

      const current = sections
        .filter((section) => section.getBoundingClientRect().top <= 160)
        .at(-1)

      setActiveSection(current?.id ?? '')
    }

    updateNavbar()

    window.addEventListener('scroll', updateNavbar, { passive: true })
    window.addEventListener('resize', updateNavbar)

    return () => {
      window.removeEventListener('scroll', updateNavbar)
      window.removeEventListener('resize', updateNavbar)
    }
  }, [])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    window.addEventListener('keydown', handleEscape)

    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  const closeMenu = () => setMenuOpen(false)

  const scrollToFeatures = () => {
    closeMenu()

    document.getElementById('features')?.scrollIntoView({
      behavior: reduceMotion ? 'instant' : 'smooth',
      block: 'start',
    })
  }

  const handleHowItWorks = () => {
    closeMenu()
    onHowItWorksClick()
  }

  return (
    <motion.header
      initial={reduceMotion ? false : { opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease }}
      className={`fixed inset-x-0 top-0 z-[100] border-b transition-all duration-500 ${
        scrolled || menuOpen
          ? 'border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-2xl'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div className="relative mx-auto flex h-[84px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">

        {/* BULWARK LOGO */}
        <motion.a
          href="/"
          onClick={closeMenu}
          aria-label="Bulwark home"
          whileHover={reduceMotion ? undefined : { scale: 1.03 }}
          whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          className="flex shrink-0 items-center gap-3"
        >
          <img
            src={bulwarklogo}
            alt="Bulwark"
            className="h-12 w-12 object-contain"
          />

          <span className="text-[22px] font-semibold tracking-[-0.045em] text-[var(--ink)]">
            Bulwark
          </span>
        </motion.a>

        {/* DESKTOP NAVIGATION */}
        <nav
          aria-label="Main navigation"
          className="absolute left-1/2 hidden h-full -translate-x-1/2 items-center gap-8 lg:flex"
        >
          {navLinks.map((link) => {
            const isActive = activeSection === link.id

            const linkClass = `
              group relative flex h-full items-center
              text-[14px] font-medium
              transition-colors duration-300
              ${
                isActive
                  ? 'text-[var(--ink)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }
            `

            const content = (
              <>
                {link.label}

                {isActive && (
                  <motion.span
                    layoutId="bulwark-active-underline"
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--pq)]"
                    transition={{
                      type: 'spring',
                      stiffness: 350,
                      damping: 30,
                    }}
                  />
                )}
              </>
            )

            return link.action ? (
              <button
                key={link.id}
                type="button"
                onClick={handleHowItWorks}
                className={linkClass}
              >
                {content}
              </button>
            ) : (
              <a
                key={link.id}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={linkClass}
              >
                {content}
              </a>
            )
          })}
        </nav>

        {/* DESKTOP ACTIONS */}
        <div className="hidden items-center gap-4 lg:flex">
          <motion.a
            href="/dashboard"
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="
              inline-flex h-11 items-center justify-center
              rounded-full border border-transparent px-5
              text-[14px] font-medium text-[var(--ink-2)]
              transition-all duration-300
              hover:border-[var(--border)]
              hover:bg-[var(--surface)]
              hover:text-[var(--ink)]
            "
          >
            Dashboard
          </motion.a>

          <motion.button
            type="button"
            onClick={scrollToFeatures}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="
              group inline-flex h-11 items-center justify-center
              gap-2.5 rounded-full bg-[var(--accent)]
              px-5 text-[13px] font-semibold
              text-[var(--accent-ink)]
              transition-all duration-300 hover:opacity-90
            "
          >
            Explore Bulwark

            <ArrowUpRight
              size={16}
              className="
                transition-transform duration-300
                group-hover:-translate-y-0.5
                group-hover:translate-x-0.5
              "
            />
          </motion.button>
        </div>

        {/* MOBILE MENU TOGGLE */}
        <motion.button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="bulwark-mobile-menu"
          whileTap={reduceMotion ? undefined : { scale: 0.92 }}
          className="
            flex h-10 w-10 items-center justify-center
            rounded-xl border border-[var(--border)]
            bg-[var(--surface)] text-[var(--ink)]
            transition-colors hover:bg-[var(--surface-2)]
            lg:hidden
          "
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={menuOpen ? 'close' : 'menu'}
              initial={reduceMotion ? false : { opacity: 0, rotate: -45 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, rotate: 45 }}
              transition={{ duration: 0.15 }}
              className="flex"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>

      {/* MOBILE NAVIGATION */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="bulwark-mobile-menu"
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease }}
            aria-label="Mobile navigation"
            className="
              overflow-hidden border-t border-[var(--border)]
              bg-[var(--bg)] lg:hidden
            "
          >
            <div className="space-y-1 px-5 pb-6 pt-3 sm:px-8">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id

                const linkClass = `
                  flex w-full items-center justify-between
                  rounded-xl px-4 py-3.5 text-left
                  text-[15px] font-medium
                  transition-colors duration-200
                  ${
                    isActive
                      ? 'bg-[var(--surface-2)] text-[var(--pq)]'
                      : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
                  }
                `

                const content = (
                  <>
                    {link.label}

                    <ArrowUpRight
                      size={15}
                      className="text-[var(--ink-3)]"
                    />
                  </>
                )

                return link.action ? (
                  <button
                    key={link.id}
                    type="button"
                    onClick={handleHowItWorks}
                    className={linkClass}
                  >
                    {content}
                  </button>
                ) : (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={closeMenu}
                    aria-current={isActive ? 'location' : undefined}
                    className={linkClass}
                  >
                    {content}
                  </a>
                )
              })}

              <a
                href="/dashboard"
                onClick={closeMenu}
                className="
                  flex items-center justify-between
                  rounded-xl px-4 py-3.5
                  text-[15px] font-medium text-[var(--ink-2)]
                  transition-colors
                  hover:bg-[var(--surface-2)] hover:text-[var(--ink)]
                "
              >
                Dashboard

                <ArrowUpRight
                  size={15}
                  className="text-[var(--ink-3)]"
                />
              </a>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="
                    group flex h-12 w-full items-center
                    justify-center gap-2 rounded-full
                    bg-[var(--accent)] text-[14px]
                    font-semibold text-[var(--accent-ink)]
                    transition-colors hover:opacity-90
                  "
                >
                  Explore Bulwark

                  <ArrowUpRight
                    size={16}
                    className="
                      transition-transform
                      group-hover:-translate-y-0.5
                      group-hover:translate-x-0.5
                    "
                  />
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  )
}

export default Navbar
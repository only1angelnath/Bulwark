import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'

import {
  ArrowUpRight,
  ScanSearch,
  ShieldCheck,
  LockKeyhole,
  Globe,
  Shield,
  Clock3,
  Layers3,
  ChevronRight,
  Fingerprint,
  Radio,
} from 'lucide-react'

import './Overview.css'

import { readHistory } from '../../lib/history'

const workspaceStats = [
  {
    label: 'Risk score',
    value: '—',
    detail: 'No scan completed',
    icon: Shield,
  },
  {
    label: 'Readiness scans',
    value: '0',
    detail: 'Completed scans',
    icon: ScanSearch,
  },
  {
    label: 'Audit reports',
    value: '0',
    detail: 'Recorded reports',
    icon: ShieldCheck,
  },
  {
    label: 'Environment',
    value: 'Testnet',
    detail: 'Live reads',
    icon: Globe,
  },
]

const workspaceActions = [
  {
    title: 'Readiness Scanner',
    description: 'Explore account readiness and review scan results.',
    icon: ScanSearch,
    path: '/dashboard/scanner',
  },
  {
    title: 'Bypass Auditor',
    description: 'Review protection coverage and audit findings.',
    icon: ShieldCheck,
    path: '/dashboard/auditor',
  },
  {
    title: 'Guard Vault',
    description: 'Inspect vault protection and migration status.',
    icon: LockKeyhole,
    path: '/dashboard/vault',
  },
]

const ease = [0.22, 1, 0.36, 1] as const

function Overview() {
  const reduceMotion = useReducedMotion()
  const history = readHistory()
  const scans = history.filter((entry) => entry.kind === 'scan')
  const live: Record<string, string> = {
    'Risk score': scans[0]?.summary.match(/\d+/)?.[0] ?? '—',
    'Readiness scans': String(scans.length),
    'Audit reports': String(history.filter((entry) => entry.kind === 'audit').length),
  }

  return (
    <motion.main
      className="bw-overview"
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease }}
    >
      {/* HEADER */}

      <header className="bw-header">
        <div>
          <div className="bw-eyebrow">
            <span className="bw-live-dot" />
            Bulwark Workspace
          </div>

          <h1>Security Overview</h1>

          <p>
            Your post-quantum workspace at a glance.
          </p>
        </div>

        <Link to="/dashboard/auditor" className="bw-primary-button">
          Try the live demo
          <ArrowUpRight size={16} />
        </Link>

        <Link
          to="/dashboard/scanner"
          className="bw-primary-button"
        >
          <ScanSearch size={18} />
          Open scanner
          <ArrowUpRight size={16} />
        </Link>
      </header>

      {/* STATISTICS */}

      <section
        className="bw-stats"
        aria-label="Workspace statistics"
      >
        {workspaceStats.map((stat, index) => {
          const Icon = stat.icon

          return (
            <motion.article
              key={stat.label}
              className="bw-stat-card"
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: reduceMotion ? 0 : index * 0.08,
                ease,
              }}
              whileHover={
                reduceMotion ? undefined : { y: -5 }
              }
            >
              <div className="bw-stat-top">
                <div className="bw-icon">
                  <Icon size={21} strokeWidth={1.7} />
                </div>

                <span className="bw-stat-label">
                  {stat.label}
                </span>
              </div>

              <div className="bw-stat-value">
                {live[stat.label] ?? stat.value}
              </div>

              <p className="bw-stat-detail">
                {stat.label === 'Risk score' && scans[0] ? 'Latest scan' : stat.detail}
              </p>
            </motion.article>
          )
        })}
      </section>

      {/* MAIN DASHBOARD */}

      <div className="bw-main-grid">

        {/* READINESS PANEL */}

        <motion.section
          className="bw-panel bw-readiness"
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.55,
            delay: reduceMotion ? 0 : 0.2,
            ease,
          }}
        >
          <div className="bw-panel-header">
            <div>
              <h2>Readiness overview</h2>
              <p>Account readiness status</p>
            </div>

            <Fingerprint
              size={24}
              className="bw-accent"
            />
          </div>

          <div className="bw-readiness-visual">

            {/* Animated readiness instrument */}

            <div className="bw-orbit">
              <div className="bw-orbit-ring" />

              <div className="bw-orbit-center">
                <Shield
                  size={32}
                  strokeWidth={1.5}
                />
              </div>
            </div>

            <h3>{scans[0]?.summary ?? 'No scan results yet'}</h3>

            <p>
              {scans[0]?.address ?? 'Start a readiness scan to populate your workspace with results.'}
            </p>

            <Link
              to="/dashboard/scanner"
              className="bw-primary-button"
            >
              Start scan
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="bw-status">
            <div className="bw-status-label">
              <Radio size={16} />
              Workspace status
            </div>

            <span className="bw-status-badge">
              <span className="bw-live-dot" />
              {scans[0] ? 'Scan complete' : 'Awaiting scan'}
            </span>
          </div>
        </motion.section>

        {/* WORKSPACE TOOLS */}

        <motion.section
          className="bw-panel"
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.55,
            delay: reduceMotion ? 0 : 0.3,
            ease,
          }}
        >
          <div className="bw-panel-header">
            <div>
              <h2>Workspace tools</h2>
              <p>Explore your available tools.</p>
            </div>
          </div>

          <div className="bw-tools">
            {workspaceActions.map((action) => {
              const Icon = action.icon

              return (
                <Link
                  key={action.path}
                  to={action.path}
                  className="bw-tool"
                >
                  <div className="bw-icon">
                    <Icon
                      size={21}
                      strokeWidth={1.7}
                    />
                  </div>

                  <div className="bw-tool-content">
                    <h3>{action.title}</h3>
                    <p>{action.description}</p>
                  </div>

                  <ChevronRight
                    size={18}
                    className="bw-chevron"
                  />
                </Link>
              )
            })}
          </div>
        </motion.section>
      </div>

      {/* RECENT ACTIVITY */}

      <motion.section
        className="bw-panel"
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 20 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.55,
          delay: reduceMotion ? 0 : 0.4,
          ease,
        }}
      >
        <div className="bw-panel-header">
          <div className="bw-activity-heading">
            <div className="bw-icon">
              <Clock3 size={20} />
            </div>

            <div>
              <h2>Recent activity</h2>
              <p>Workspace history</p>
            </div>
          </div>

          <Link
            to="/dashboard/activity"
            className="bw-text-link"
          >
            View all
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="bw-activity-empty">
          <Layers3
            size={27}
            className="bw-accent"
          />

          <h3>{history[0] ? `${history[0].kind[0].toUpperCase()}${history[0].kind.slice(1)}: ${history[0].summary}` : 'No activity yet'}</h3>

          <p>
            {history[0]?.address ?? 'Your workspace activity will appear here once events are recorded.'}
          </p>
        </div>
      </motion.section>
    </motion.main>
  )
}

export default Overview
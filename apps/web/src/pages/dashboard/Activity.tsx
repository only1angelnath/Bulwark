import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  Activity as ActivityIcon,
  ScanLine,
  ShieldCheck,
  Shield,
  Vault,
  Clock3,
  Fingerprint,
  History,
  Copy,
  Check,
  ChevronDown,
  Database,
  Layers3,
  Inbox,
  FileSearch,
} from 'lucide-react'

import { readHistory } from '../../lib/history'

import './Activity.css'

type HistoryEntry = ReturnType<typeof readHistory>[number]

function ActivityKindIcon({
  kind,
  size = 20,
  strokeWidth = 1.8,
}: {
  kind: string
  size?: number
  strokeWidth?: number
}) {
  const value = kind.toLowerCase()

  if (value.includes('scan')) {
    return <ScanLine size={size} strokeWidth={strokeWidth} />
  }

  if (value.includes('audit')) {
    return <ShieldCheck size={size} strokeWidth={strokeWidth} />
  }

  if (value.includes('vault')) {
    return <Vault size={size} strokeWidth={strokeWidth} />
  }

  return <FileSearch size={size} strokeWidth={strokeWidth} />
}

function getActivityLabel(kind: string) {
  const value = kind.toLowerCase()

  if (value.includes('scan')) return 'Readiness scan'
  if (value.includes('audit')) return 'Bypass audit'
  if (value.includes('vault')) return 'Vault read'

  return kind
}

function formatDate(value: HistoryEntry['at']) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(value: HistoryEntry['at']) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Unknown time'

  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Activity() {
  const entries = readHistory()
  const reducedMotion = useReducedMotion()

  const uniqueAddresses = new Set(
    entries.map((entry) => entry.address),
  ).size

  const uniqueTypes = new Set(
    entries.map((entry) => entry.kind),
  ).size

  const metrics = [
    {
      label: 'Total lookups',
      value: entries.length,
      icon: <ActivityIcon size={20} strokeWidth={1.8} />,
    },
    {
      label: 'Unique accounts',
      value: uniqueAddresses,
      icon: <Fingerprint size={20} strokeWidth={1.8} />,
    },
    {
      label: 'Activity types',
      value: uniqueTypes,
      icon: <Layers3 size={20} strokeWidth={1.8} />,
    },
  ]

  const entrance = (delay = 0) => ({
    initial: reducedMotion
      ? false
      : { opacity: 0, y: 18 },

    animate: {
      opacity: 1,
      y: 0,
    },

    transition: {
      duration: 0.45,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  })

  return (
    <div className="activity-page">

      {/* PAGE HEADER */}

      <motion.header
        {...entrance()}
        className="activity-header"
      >
        <div className="activity-header-decoration" />

        <div className="activity-header-content">

          <div className="activity-header-icon">
            <ActivityIcon
              size={32}
              strokeWidth={1.7}
            />
          </div>

          <div className="activity-header-copy">

            <div className="activity-eyebrow">
              <History size={14} />
              WORKSPACE HISTORY
            </div>

            <h1 className="activity-title">
              Activity
            </h1>

            <p className="activity-description">
              Review your previous scans, audits and vault
              lookups. Activity is stored locally in this browser.
            </p>

          </div>

        </div>

        <div className="activity-header-footer">

          <span className="activity-local-badge">
            <span className="activity-status-dot" />
            Local history
          </span>

          <span className="activity-storage-label">
            <Database size={14} />
            Browser storage
          </span>

        </div>
      </motion.header>

      {/* ACTIVITY METRICS */}

      <motion.div
        {...entrance(0.08)}
        className="activity-metrics"
      >
        {metrics.map((metric, index) => (
          <motion.div
            key={metric.label}
            className="activity-metric"
            whileHover={
              reducedMotion
                ? undefined
                : { y: -4 }
            }
            transition={{ duration: 0.2 }}
          >
            <div className="activity-metric-top">

              <div className="activity-metric-icon">
                {metric.icon}
              </div>

              <span className="activity-metric-index">
                {String(index + 1).padStart(2, '0')}
              </span>

            </div>

            <div className="activity-metric-value">
              {metric.value}
            </div>

            <div className="activity-metric-label">
              {metric.label}
            </div>

          </motion.div>
        ))}
      </motion.div>

      {/* HISTORY PANEL */}

      <motion.section
        {...entrance(0.16)}
        className="activity-history-panel"
      >

        <div className="activity-section-header">

          <div className="activity-section-icon">
            <History size={21} />
          </div>

          <div className="activity-section-copy">

            <h2 className="activity-section-title">
              Lookup history
            </h2>

            <p className="activity-section-description">
              Previous activity recorded in this browser.
            </p>

          </div>

          <span className="activity-count">
            {entries.length}
          </span>

        </div>

        {entries.length === 0 ? (
          <EmptyActivity />
        ) : (
          <div className="activity-timeline">

            {entries.map((entry, index) => (
              <ActivityEntry
                key={`${entry.at}-${entry.address}-${index}`}
                entry={entry}
                index={index}
              />
            ))}

          </div>
        )}

      </motion.section>

      {/* LOCAL STORAGE NOTICE */}

      <motion.div
        {...entrance(0.22)}
        className="activity-privacy"
      >

        <div className="activity-privacy-icon">
          <ShieldCheck size={20} />
        </div>

        <div>

          <h3>Local activity history</h3>

          <p>
            This page reads your browser's saved lookup history.
            No server-side history is created by this page.
          </p>

        </div>

      </motion.div>

      <div className="activity-footer">
        <Shield size={15} />
        Bulwark · Activity
      </div>

    </div>
  )
}

function ActivityEntry({
  entry,
  index,
}: {
  entry: HistoryEntry
  index: number
}) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)

  const reducedMotion = useReducedMotion()

  const shortAddress =
    entry.address.length > 22
      ? `${entry.address.slice(0, 10)}...${entry.address.slice(-8)}`
      : entry.address

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(entry.address)

      setCopied(true)
      setCopyError(false)

      window.setTimeout(() => {
        setCopied(false)
      }, 1800)
    } catch {
      setCopied(false)
      setCopyError(true)
    }
  }

  return (
    <motion.article
      className="activity-entry"
      initial={
        reducedMotion
          ? false
          : { opacity: 0, x: -12 }
      }
      animate={{
        opacity: 1,
        x: 0,
      }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.05, 0.4),
      }}
    >

      <div className="activity-timeline-marker">
        <ActivityKindIcon
          kind={entry.kind}
          size={19}
          strokeWidth={1.8}
        />
      </div>

      <div className="activity-entry-card">

        <div className="activity-entry-top">

          <span className="activity-entry-type">
            <ActivityKindIcon
              kind={entry.kind}
              size={13}
        />
            {getActivityLabel(entry.kind)}
          </span>

          <span className="activity-entry-time">
            <Clock3 size={13} />
            {formatTime(entry.at)}
          </span>

        </div>

        <h3 className="activity-entry-title">
          {entry.summary}
        </h3>

        <div className="activity-address">

          <Fingerprint size={15} />

          <span>{shortAddress}</span>

        </div>

        <div className="activity-entry-bottom">

          <span className="activity-entry-date">
            {formatDate(entry.at)}
          </span>

          <button
            type="button"
            className="activity-details-button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Hide details' : 'View details'}

            <motion.span
              animate={{
                rotate: expanded ? 180 : 0,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.2,
              }}
            >
              <ChevronDown size={15} />
            </motion.span>
          </button>

        </div>

        <AnimatePresence initial={false}>

          {expanded && (
            <motion.div
              className="activity-details"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.25,
              }}
              style={{ overflow: 'hidden' }}
            >

              <div className="activity-details-inner">

                <div className="activity-detail-label">
                  Account address
                </div>

                <div className="activity-full-address">

                  <code>{entry.address}</code>

                  <button
                    type="button"
                    className="activity-copy-button"
                    onClick={copyAddress}
                    aria-label="Copy account address"
                    title={copied ? 'Copied' : 'Copy address'}
                  >
                    {copied ? (
                      <Check size={16} />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>

                </div>

                <span
                  className="activity-copy-feedback"
                  role="status"
                >
                  {copied
                    ? 'Address copied.'
                    : copyError
                      ? 'Could not copy. Select the address manually.'
                      : ''}
                </span>

                <div className="activity-detail-grid">

                  <div>
                    <div className="activity-detail-label">
                      Lookup type
                    </div>

                    <div className="activity-detail-value">
                      {entry.kind}
                    </div>
                  </div>

                  <div>
                    <div className="activity-detail-label">
                      Recorded at
                    </div>

                    <div className="activity-detail-value">
                      {formatDate(entry.at)} · {formatTime(entry.at)}
                    </div>
                  </div>

                </div>

              </div>

            </motion.div>
          )}

        </AnimatePresence>

      </div>

    </motion.article>
  )
}

function EmptyActivity() {
  const reducedMotion = useReducedMotion()

  return (
    <div className="activity-empty">

      <motion.div
        className="activity-empty-icon"
        animate={
          reducedMotion
            ? undefined
            : { y: [0, -6, 0] }
        }
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <Inbox size={32} strokeWidth={1.5} />
      </motion.div>

      <h3>No activity yet</h3>

      <p>
        Your lookup history will appear here after you run
        a readiness scan, bypass audit or vault read.
      </p>

      <div className="activity-empty-tags">

        <span>
          <ScanLine size={14} />
          Scan
        </span>

        <span>
          <ShieldCheck size={14} />
          Audit
        </span>

        <span>
          <Vault size={14} />
          Vault
        </span>

      </div>

    </div>
  )
}
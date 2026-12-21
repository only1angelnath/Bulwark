
import { useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'

import {
  Activity as ActivityIcon,
  ScanSearch,
  ShieldCheck,
  LockKeyhole,
  Search,
  ChevronDown,
  Clock3,
  Layers3,
  SlidersHorizontal,
  Inbox,
  FileText,
  ArrowUpRight,
  Radio,
  X,
  BarChart3,
  Fingerprint,
  Sparkles,
} from 'lucide-react'

type Category = 'Scanner' | 'Auditor' | 'Vault'
type FilterCategory = 'All' | Category

type ActivityEvent = {
  id: string
  title: string
  description: string
  category: Category
  time: string
  detail: string
}

const events: ActivityEvent[] = [
  {
    id: 'ACT-006',
    title: 'Vault preview opened',
    description: 'Guard Vault interface displayed.',
    category: 'Vault',
    time: 'Example event',
    detail: 'Illustrative vault interface event. No live vault operation was performed.',
  },
  {
    id: 'ACT-005',
    title: 'Audit report viewed',
    description: 'Example audit report opened.',
    category: 'Auditor',
    time: 'Example event',
    detail: 'Sample activity representing a report being displayed.',
  },
  {
    id: 'ACT-004',
    title: 'Readiness report viewed',
    description: 'Example readiness results displayed.',
    category: 'Scanner',
    time: 'Example event',
    detail: 'Sample activity representing a readiness report being displayed.',
  },
  {
    id: 'ACT-003',
    title: 'Vault overview displayed',
    description: 'Demo environment overview loaded.',
    category: 'Vault',
    time: 'Example event',
    detail: 'Illustrative event for the vault overview screen.',
  },
  {
    id: 'ACT-002',
    title: 'Auditor preview opened',
    description: 'Example auditor dashboard displayed.',
    category: 'Auditor',
    time: 'Example event',
    detail: 'Sample interface activity. No live audit was performed.',
  },
  {
    id: 'ACT-001',
    title: 'Scanner preview opened',
    description: 'Readiness Scanner interface displayed.',
    category: 'Scanner',
    time: 'Example event',
    detail: 'Sample interface activity. No live scan was performed.',
  },
]

const categoryConfig = {
  Scanner: {
    icon: ScanSearch,
    color: '#8AB4FF',
    background: 'rgba(138, 180, 255, 0.12)',
    border: 'rgba(138, 180, 255, 0.25)',
  },
  Auditor: {
    icon: ShieldCheck,
    color: '#A78BFA',
    background: 'rgba(167, 139, 250, 0.12)',
    border: 'rgba(167, 139, 250, 0.25)',
  },
  Vault: {
    icon: LockKeyhole,
    color: '#38BDF8',
    background: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(56, 189, 248, 0.25)',
  },
}

const categories: FilterCategory[] = [
  'All',
  'Scanner',
  'Auditor',
  'Vault',
]

const chartCategories: Category[] = [
  'Scanner',
  'Auditor',
  'Vault',
]

const summaries = [
  {
    label: 'Total activity',
    category: 'All',
    icon: ActivityIcon,
    description: 'All example events',
    color: '#A78BFA',
    background: 'rgba(167, 139, 250, 0.12)',
  },
  {
    label: 'Scanner',
    category: 'Scanner',
    description: 'Scanner events',
    ...categoryConfig.Scanner,
  },
  {
    label: 'Auditor',
    category: 'Auditor',
    description: 'Auditor events',
    ...categoryConfig.Auditor,
  },
  {
    label: 'Guard Vault',
    category: 'Vault',
    description: 'Vault events',
    ...categoryConfig.Vault,
  },
] as const

function Activity() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<FilterCategory>('All')
  const [expanded, setExpanded] = useState<string | null>(null)

  const reduceMotion = useReducedMotion()

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase()

    return events.filter((event) => {
      const matchesCategory =
        category === 'All' || event.category === category

      const matchesSearch = [
        event.title,
        event.description,
        event.id,
        event.category,
        event.detail,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)

      return matchesCategory && matchesSearch
    })
  }, [search, category])

  const counts = {
    Scanner: events.filter((event) => event.category === 'Scanner').length,
    Auditor: events.filter((event) => event.category === 'Auditor').length,
    Vault: events.filter((event) => event.category === 'Vault').length,
  }

  let accumulated = 0

  const chartGradient = chartCategories.map((item) => {
    const start = accumulated

    accumulated += events.length
      ? (counts[item] / events.length) * 100
      : 0

    return `${categoryConfig[item].color} ${start}% ${accumulated}%`
  }).join(', ')

  const selectCategory = (value: FilterCategory) => {
    setCategory(value)
    setExpanded(null)
  }

  const clearFilters = () => {
    setSearch('')
    setCategory('All')
    setExpanded(null)
  }

  return (
    <div className="space-y-6 pb-10">

      {/* HERO BANNER */}
      <motion.section
        initial={{ opacity: 0, y: reduceMotion ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)]"
      >
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 85% 15%, rgba(118,85,232,0.20), transparent 55%), radial-gradient(ellipse at 5% 100%, rgba(138,180,255,0.08), transparent 45%)',
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_240px] lg:p-10">

          <div>
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-2)]">
                <Radio size={13} className="text-[var(--pq)]" />
                Workspace activity
              </span>

              <span className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--ink-3)]">
                Demo data
              </span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
              Activity
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--ink-2)] sm:text-base">
              Explore workspace events across the Readiness Scanner,
              Bypass Auditor and Guard Vault in one unified timeline.
            </p>

            <div className="mt-6 flex items-center gap-2 text-xs text-[var(--ink-3)]">
              <Layers3 size={15} />
              <span>3 workspace modules</span>
              <span className="mx-1">•</span>
              <span>{events.length} example events</span>
            </div>
          </div>

          {/* Activity distribution */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex size-44 items-center justify-center">

              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full"
                style={{
                  background: events.length
                    ? `conic-gradient(${chartGradient})`
                    : 'var(--border)',
                  boxShadow: '0 0 40px rgba(118,85,232,0.15)',
                }}
              />

              <div className="absolute inset-[10px] flex flex-col items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]">
                <BarChart3 size={19} className="text-[var(--pq)]" />

                <span className="mt-1 text-4xl font-semibold tabular-nums text-[var(--ink)]">
                  {events.length}
                </span>

                <span className="text-xs text-[var(--ink-3)]">
                  Total events
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {chartCategories.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-1.5 text-xs text-[var(--ink-2)]"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: categoryConfig[item].color }}
                  />

                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {summaries.map((item, index) => {
          const Icon = item.icon
          const active = category === item.category

          const count =
            item.category === 'All'
              ? events.length
              : counts[item.category]

          return (
            <motion.button
              key={item.category}
              type="button"
              onClick={() => selectCategory(item.category)}
              aria-pressed={active}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: reduceMotion ? 0 : index * 0.06,
              }}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              className="relative overflow-hidden rounded-2xl border bg-[var(--surface)] p-4 text-left transition-colors sm:p-5"
              style={{
                borderColor: active ? item.color : 'var(--border)',
              }}
            >
              {active && (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{ background: item.color }}
                />
              )}

              <div className="flex items-center justify-between">
                <div
                  className="flex size-11 items-center justify-center rounded-xl"
                  style={{
                    background: item.background,
                    color: item.color,
                  }}
                >
                  <Icon size={21} />
                </div>

                <ArrowUpRight
                  size={16}
                  className="text-[var(--ink-3)]"
                />
              </div>

              <p className="mt-5 text-3xl font-semibold tabular-nums text-[var(--ink)]">
                {count.toString().padStart(2, '0')}
              </p>

              <p className="mt-1 text-sm font-medium text-[var(--ink)]">
                {item.label}
              </p>

              <p className="mt-1 text-xs text-[var(--ink-3)]">
                {item.description}
              </p>
            </motion.button>
          )
        })}
      </div>

      {/* TIMELINE PANEL */}
      <motion.section
        initial={{ opacity: 0, y: reduceMotion ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.45,
          delay: reduceMotion ? 0 : 0.15,
        }}
        className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)]"
      >
        {/* Panel header */}
        <div className="border-b border-[var(--border)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
                <ActivityIcon size={21} />
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[var(--ink)]">
                  Activity timeline
                </h2>

                <p className="mt-1 text-sm text-[var(--ink-3)]">
                  Browse workspace event history.
                </p>
              </div>
            </div>

            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs text-[var(--ink-2)]">
              {filteredEvents.length} events
            </span>
          </div>

          {/* Search */}
          <div className="relative mt-6">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-3)]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setExpanded(null)
              }}
              placeholder="Search activity, event ID or module..."
              aria-label="Search activity"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-3.5 pl-11 pr-10 text-sm text-[var(--ink)] outline-none transition placeholder:text-[var(--ink-3)] focus:border-[var(--pq)] focus:ring-2 focus:ring-[var(--pq)]/15"
            />

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setExpanded(null)
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface)]"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <SlidersHorizontal
              size={15}
              className="mr-1 text-[var(--ink-3)]"
            />

            {categories.map((item) => {
              const active = category === item

              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectCategory(item)}
                  className={`rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                    active
                      ? 'border-[var(--pq)] bg-[var(--pq)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  {item === 'All' ? 'All events' : item}
                </button>
              )
            })}
          </div>
        </div>

        {/* Timeline content */}
        <div className="p-5 sm:p-6">
          {filteredEvents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-16 text-center"
            >
              <div className="flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--ink-3)]">
                <Inbox size={30} />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-[var(--ink)]">
                No matching events
              </h3>

              <p className="mt-2 max-w-xs text-sm text-[var(--ink-3)]">
                Try another search term or reset your filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-[var(--pq)] px-5 py-2.5 text-sm font-medium text-white"
              >
                Clear filters
              </button>
            </motion.div>
          ) : (
            <div>
              <div className="mb-5 flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
                  Example history
                </span>

                <div className="h-px flex-1 bg-[var(--border)]" />
              </div>

              <div className="space-y-1">
                <AnimatePresence initial={false}>
                  {filteredEvents.map((event, index) => {
                    const config = categoryConfig[event.category]
                    const Icon = config.icon
                    const isExpanded = expanded === event.id
                    const isLast = index === filteredEvents.length - 1

                    return (
                      <motion.div
                        key={event.id}
                        layout={!reduceMotion}
                        initial={{
                          opacity: 0,
                          y: reduceMotion ? 0 : 8,
                        }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="relative flex gap-3 sm:gap-4"
                      >
                        {/* Timeline connector */}
                        {!isLast && (
                          <div
                            aria-hidden="true"
                            className="absolute bottom-[-8px] left-[21px] top-[44px] w-px bg-[var(--border)]"
                          />
                        )}

                        {/* Event icon */}
                        <div
                          className="relative z-10 mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            color: config.color,
                            background: config.background,
                            borderColor: config.border,
                          }}
                        >
                          <Icon size={20} />
                        </div>

                        {/* Event card */}
                        <div className="mb-3 min-w-0 flex-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]">
                          <button
                            type="button"
                            onClick={() =>
                              setExpanded(isExpanded ? null : event.id)
                            }
                            aria-expanded={isExpanded}
                            aria-controls={
                              isExpanded
                                ? `details-${event.id}`
                                : undefined
                            }
                            className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-[var(--surface)] sm:p-5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-[var(--ink)] sm:text-base">
                                  {event.title}
                                </span>

                                <span
                                  className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                                  style={{
                                    color: config.color,
                                    background: config.background,
                                    borderColor: config.border,
                                  }}
                                >
                                  {event.category}
                                </span>
                              </div>

                              <span className="mt-1.5 block text-sm leading-6 text-[var(--ink-2)]">
                                {event.description}
                              </span>

                              <span className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-3)]">
                                <span className="flex items-center gap-1.5">
                                  <Clock3 size={13} />
                                  {event.time}
                                </span>

                                <span className="font-mono">
                                  {event.id}
                                </span>
                              </span>
                            </div>

                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-3)]">
                              <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>

                          {/* Expanded details */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                id={`details-${event.id}`}
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{
                                  duration: reduceMotion ? 0 : 0.22,
                                }}
                                className="overflow-hidden"
                              >
                                <div className="mx-4 mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:mx-5 sm:mb-5">
                                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                                    <FileText
                                      size={16}
                                      className="text-[var(--pq)]"
                                    />

                                    Event details
                                  </div>

                                  <p className="mt-2 text-sm leading-6 text-[var(--ink-2)]">
                                    {event.detail}
                                  </p>

                                  <div className="mt-4 grid gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
                                    <div>
                                      <p className="text-xs text-[var(--ink-3)]">
                                        Event ID
                                      </p>

                                      <p className="mt-1 font-mono text-xs text-[var(--ink)]">
                                        {event.id}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-[var(--ink-3)]">
                                        Source module
                                      </p>

                                      <p className="mt-1 text-sm text-[var(--ink)]">
                                        {event.category}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-2)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-3)]">
            <Fingerprint size={15} />
            Bulwark activity history
          </div>

          <span className="text-xs text-[var(--ink-3)]">
            Showing {filteredEvents.length} of {events.length} events
          </span>
        </div>
      </motion.section>

      {/* Demo information */}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--pq)]">
          <Sparkles size={17} />
        </div>

        <div>
          <p className="text-sm font-medium text-[var(--ink)]">
            Demonstration workspace
          </p>

          <p className="mt-1 text-xs leading-5 text-[var(--ink-3)]">
            Activity shown here is illustrative. These example events
            are not live scanner, auditor or vault records.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Activity

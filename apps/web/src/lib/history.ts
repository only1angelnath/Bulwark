/** Real lookups made in this browser. Public addresses and results only. */
export type Entry = { kind: 'scan' | 'audit' | 'vault'; address: string; summary: string; at: number }
const KEY = 'bulwark-history'

export function readHistory(): Entry[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? (list as Entry[]) : []
  } catch {
    return []
  }
}

export function record(entry: Omit<Entry, 'at'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([{ ...entry, at: Date.now() }, ...readHistory()].slice(0, 30)))
  } catch {
    // Storage can be unavailable; the lookup itself still works.
  }
}

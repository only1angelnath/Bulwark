
import type { ScanResult, AuditResult, VaultStatus, ApiError } from '@bulwark/core'
import { record } from './history'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8787'

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}?network=testnet`, { signal })

  if (!response.ok) {
    const data = await response.json().catch(() => null) as ApiError | null
    throw new Error(data?.error?.message || 'The request failed. Please try again.')
  }

  return response.json() as Promise<T>
}

export async function getScanResult(address: string, signal?: AbortSignal): Promise<ScanResult> {
  const result = await get<ScanResult>(`/scan/${encodeURIComponent(address)}`, signal)
  record({ kind: 'scan', address, summary: `Risk score ${result.score} (${result.band})` })
  return result
}

export async function getAudit(id: string): Promise<AuditResult> {
  const result = await get<AuditResult>(`/audit/${encodeURIComponent(id)}`)
  const count = result.findings.length
  record({ kind: 'audit', address: id, summary: result.protected ? 'No bypass found' : `${count} finding(s)` })
  return result
}

export async function getVaultStatus(id: string): Promise<VaultStatus> {
  const result = await get<VaultStatus>(`/vault/${encodeURIComponent(id)}/status`)
  record({ kind: 'vault', address: id, summary: `Phase ${result.phase}` })
  return result
}

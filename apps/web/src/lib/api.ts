
import type { ScanResult, ApiError } from '@bulwark/core'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8787'

export async function getScanResult(
  address: string,
  signal?: AbortSignal,
): Promise<ScanResult> {
  const response = await fetch(
    `${API_BASE_URL}/scan/${encodeURIComponent(address)}?network=testnet`,
    { signal },
  )

  if (!response.ok) {
    const data = await response.json().catch(() => null) as ApiError | null

    throw new Error(
      data?.error?.message || 'Unable to load scan results.',
    )
  }

  return response.json() as Promise<ScanResult>
}

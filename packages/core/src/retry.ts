/** Retries a call that failed in transit (dropped connection, timeout). Never wrap a call whose failure is an answer. */
import type { rpc } from "@stellar/stellar-sdk";

export async function retryTransient<T>(fn: () => Promise<T>, opts: { attempts?: number; baseMs?: number } = {}): Promise<T> {
  const attempts = opts.attempts ?? 3;
  const baseMs = opts.baseMs ?? 200;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, baseMs * 2 ** i));
    }
  }
  throw last;
}

export const latestLedger = async (server: rpc.Server): Promise<number> => (await retryTransient(() => server.getLatestLedger())).sequence;

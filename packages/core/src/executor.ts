/** Runs a migration plan to the end: re-plans from chain state after every step, so it is safe to re-run. */
import type { rpc } from "@stellar/stellar-sdk";
import { planMigration, type PlanChain, type PlanRequest } from "./planner.js";
import { retryTransient } from "./retry.js";
import { signAndSend, type SendRequest, type VaultSigners } from "./signing.js";
import type { MigrationPlan, MigrationStep } from "./types.js";

const PLAN_CALLS = ["add_signer", "record_canary", "begin_tighten", "finalize_tighten"];

export interface Executed { step: MigrationStep; hash: string }

export function sendRequest(plan: MigrationPlan, step: MigrationStep, signers: VaultSigners): SendRequest {
  const base = { unsignedXdr: step.unsignedXdr!, wallet: signers.wallet };
  if (step.signer === "classic-wallet") return base;
  return { ...base, vault: { id: plan.vault!, allow: { contract: plan.vault!, functions: PLAN_CALLS }, lane: step.signer, signers } };
}

export async function executePlan(
  server: rpc.Server,
  chain: PlanChain,
  request: PlanRequest,
  signers: VaultSigners,
  opts: { log?: (line: string) => void; waitMs?: number; send?: typeof signAndSend } = {},
): Promise<{ plan: MigrationPlan; executed: Executed[] }> {
  const { log = () => {}, waitMs = 5000, send = signAndSend } = opts;
  const executed: Executed[] = [];
  const sent = new Set<string>();
  for (let round = 0; round < 200; round++) {
    // Planning only reads the chain, so a dropped connection is safe to retry. Sends are not retried.
    const plan = await retryTransient(() => planMigration(chain, request), { attempts: 5, baseMs: 1000 });
    if (plan.blockers.length) throw new Error(plan.blockers.join(" "));
    const step = plan.steps.find((s) => !s.done);
    if (!step) return { plan, executed };
    const key = `${step.kind}:${step.title}`;
    if (!step.unsignedXdr || sent.has(key)) {
      // Timelock still running, or the chain has not caught up with the last send yet.
      if (step.kind !== "finalize-tighten" && !sent.has(key)) throw new Error(`Cannot build step: ${step.title}. ${plan.warnings.join(" ")}`);
      log(`waiting: ${plan.warnings[0] ?? step.title}`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    const { hash } = await send(server, sendRequest(plan, step, signers));
    sent.add(key);
    executed.push({ step, hash });
    log(`ok: ${step.title} -> ${hash}`);
  }
  throw new Error("The plan did not finish. Run again: finished steps are skipped.");
}

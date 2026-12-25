/** Reads a Guard Vault's state through its view functions. Read-only simulation, no keys. */
import { rpc, xdr } from "@stellar/stellar-sdk";
import { ViewError, simView, type View } from "./oz-reader.js";
import { latestLedger } from "./retry.js";
import type { Algorithm, Network, Phase, VaultStatus } from "./types.js";

/** The address does not answer like a Guard Vault (no `phase` view). */
export class NotAVaultError extends Error {}

const PHASES: Phase[] = ["Legacy", "PqAdded", "CanaryOk", "Hybrid", "Strict", "PqOnly"];
const ALGS: Record<string, Algorithm> = { Ed25519: "ed25519", MlDsa44: "ml-dsa-44", MlDsa65: "ml-dsa-65", MlDsa87: "ml-dsa-87" };
const SECONDS_PER_LEDGER = 5; // approximate; used only for the hint text

const hex = (b: unknown) => Buffer.from(b as Uint8Array).toString("hex");
const variant = (v: unknown) => String((v as unknown[])[0]); // a unit enum arrives as ["Name"]

function nextAction(phase: Phase, pending: VaultStatus["pending"], pq: number): string {
  if (pending) {
    return pending.ledgersRemaining > 0
      ? `Tightening to ${pending.target} is scheduled. It can be finalized in ${pending.ledgersRemaining} ledgers (about ${Math.ceil((pending.ledgersRemaining * SECONDS_PER_LEDGER) / 60)} min). You can cancel until then.`
      : `The timelock for ${pending.target} has passed. Finalize to apply it.`;
  }
  switch (phase) {
    case "Legacy": return "One classical key controls this vault. Add an ML-DSA signer to start.";
    case "PqAdded": return "ML-DSA signer added. Record the canary: one ML-DSA-only action that proves the post-quantum path works on chain.";
    case "CanaryOk": return "Canary proven. Start the tightening timelock to require both signatures for sensitive actions.";
    case "Hybrid": return pq < 2
      ? "Sensitive actions now need both signatures. Add a spare ML-DSA signer before tightening further."
      : "Sensitive actions now need both signatures. Strict (both signatures for every action) is the next step.";
    case "Strict": return "Migration is complete: every action needs both signatures. This is the recommended setting. An optional last step (PqOnly) on the Protect page removes the wallet signature.";
    case "PqOnly": return "Only ML-DSA signatures authorize actions. There is no further phase.";
  }
}

export async function readVaultStatusWith(view: View, contractId: string, currentLedger: number): Promise<VaultStatus> {
  let phaseName: string;
  try {
    phaseName = variant(await view(contractId, "phase", []));
  } catch (e) {
    if (e instanceof ViewError) throw new NotAVaultError(`${contractId} does not answer like a Guard Vault`);
    throw e;
  }
  if (!PHASES.includes(phaseName as Phase)) throw new Error(`unknown phase: ${phaseName}`);
  const phase = phaseName as Phase;

  const [counts, canary, pending, ids] = await Promise.all([
    view(contractId, "counts", []) as Promise<{ classical: number; pq: number }>,
    view(contractId, "canary", []) as Promise<{ ledger: number; signer_id: Uint8Array } | null | undefined>,
    view(contractId, "pending", []) as Promise<{ target: unknown; executable_at: number } | null | undefined>,
    view(contractId, "signer_ids", []) as Promise<Uint8Array[]>,
  ]);
  const signers = await Promise.all(
    ids.map(async (id) => {
      const rec = (await view(contractId, "signer", [xdr.ScVal.scvBytes(Buffer.from(id))])) as { alg: unknown; added_ledger: number };
      const alg = ALGS[variant(rec.alg)];
      if (!alg) throw new Error(`unknown signer algorithm: ${variant(rec.alg)}`);
      return { id: hex(id), alg, addedLedger: Number(rec.added_ledger) };
    }),
  );
  const pend = pending
    ? { target: variant(pending.target) as Phase, executableAtLedger: Number(pending.executable_at), ledgersRemaining: Math.max(0, Number(pending.executable_at) - currentLedger) }
    : null;
  return {
    contractId, scannedAtLedger: currentLedger, phase,
    counts: { classical: Number(counts.classical), pq: Number(counts.pq) },
    canary: canary ? { ledger: Number(canary.ledger), signerId: hex(canary.signer_id) } : null,
    pending: pend, signers,
    nextAction: nextAction(phase, pend, Number(counts.pq)),
  };
}

export async function readVaultStatus(server: rpc.Server, source: string, contractId: string, network: Network = "testnet"): Promise<VaultStatus> {
  const sequence = await latestLedger(server);
  return readVaultStatusWith((c, f, a) => simView(server, source, c, f, a, network), contractId, sequence);
}

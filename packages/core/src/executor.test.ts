import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { executePlan } from "./executor.js";
import { parsePlanRequest, signerId, vaultAddress, type PlanChain } from "./planner.js";
import { pqKeyFromSeed, type SendRequest, type VaultSigners } from "./signing.js";
import { GUARD_VAULT_WASM_HASH } from "./testnet.js";
import type { VaultStatus } from "./types.js";

const signers: VaultSigners = { wallet: Keypair.random(), main: pqKeyFromSeed(new Uint8Array(32).fill(1)), spare: pqKeyFromSeed(new Uint8Array(32).fill(2)) };
const from = signers.wallet.publicKey();
const ids = [signers.main, signers.spare!].map((k) => signerId(2, Buffer.from(k.publicKey)));

describe("executePlan", () => {
  it("walks every step in order with the right lanes, waits out the timelock, then stops", async () => {
    let status: VaultStatus | null = null;
    let balance = "100.0000000";
    let waits = 0;
    const lanes: string[] = [];
    const chain: PlanChain = {
      account: async () => ({
        address: from, thresholds: { low: 0, med: 0, high: 0 }, signers: [{ key: from, weight: 1, type: "ed25519_public_key" }],
        balances: [{ code: "XLM", issuer: null, balance, authorized: true, clawback: false, liquidityPool: false }],
        issuers: {}, sponsorships: 0, issuersSkipped: 0,
      }),
      ledger: async () => 1,
      wasmHash: async () => (status ? GUARD_VAULT_WASM_HASH : null),
      vaultStatus: async () => {
        const s = structuredClone(status!);
        if (status!.pending && status!.pending.ledgersRemaining > 0) status!.pending.ledgersRemaining--;
        return s;
      },
      exists: async () => true,
      prepare: async () => ({ xdr: "XDR", feeXlm: "0.1" }),
    };
    const add = (i: number) => { status!.signers.push({ id: ids[i]!, alg: "ml-dsa-65", addedLedger: 1 }); status!.counts.pq++; status!.phase = "PqAdded"; };
    const canary = (i: number) => { status!.canary = { ledger: 2, signerId: ids[i]! }; status!.phase = "CanaryOk"; };
    const effects = [
      () => { status = { contractId: vaultAddress(from), scannedAtLedger: 1, phase: "Legacy", counts: { classical: 1, pq: 0 }, canary: null, pending: null, nextAction: "",
        signers: [{ id: signerId(0, Buffer.from(signers.wallet.rawPublicKey())), alg: "ed25519", addedLedger: 1 }] }; },
      () => add(0), () => add(1), () => canary(1), () => canary(0),
      () => { status!.pending = { target: "Strict", executableAtLedger: 9, ledgersRemaining: 2 }; },
      () => { status!.phase = "Strict"; status!.pending = null; },
      () => { balance = "11.0000000"; },
    ];
    const { executed } = await executePlan({} as any, chain, parsePlanRequest({
      from, pqPublicKey: Buffer.from(signers.main.publicKey).toString("hex"), sparePqPublicKey: Buffer.from(signers.spare!.publicKey).toString("hex"),
    }), signers, {
      waitMs: 0, log: (l) => { if (l.startsWith("waiting")) waits++; },
      send: async (_s: unknown, req: SendRequest) => { lanes.push(req.vault?.lane ?? "wallet"); effects[lanes.length - 1]!(); return { hash: String(lanes.length) }; },
    });
    expect(lanes).toEqual(["wallet", "vault-classical", "vault-classical", "vault-pq", "vault-pq", "vault-classical", "vault-classical", "wallet"]);
    expect(executed).toHaveLength(8);
    expect(waits).toBeGreaterThan(0);
  });
});

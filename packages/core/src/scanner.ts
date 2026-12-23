/**
 * Scanner for classic (G) accounts. Reads signers, thresholds, balances and issuer flags from Horizon,
 * then scores them as explainable factors (docs: SCANNER_AND_AUDITOR.md, Part 3). Read-only, no keys.
 * Horizon is nearing end of life (docs/ARCHITECTURE.md): RPC cannot list an account's trustlines.
 */
import type { rpc } from "@stellar/stellar-sdk";
import { latestLedger, retryTransient } from "./retry.js";
import type { AssetExposure, Network, RiskFactor, ScanResult, Severity } from "./types.js";

export class AccountNotFoundError extends Error {}

export interface ClassicSigner { key: string; weight: number; type: string }
export interface IssuerFlags { authRequired: boolean; authRevocable: boolean; clawbackEnabled: boolean }
export interface ClassicBalance { code: string; issuer: string | null; balance: string; authorized: boolean; clawback: boolean; liquidityPool: boolean; sellingLiabilities?: string }
export interface ClassicAccount {
  address: string;
  thresholds: { low: number; med: number; high: number };
  signers: ClassicSigner[];
  balances: ClassicBalance[];
  issuers: Record<string, IssuerFlags | null>; // null: issuer account could not be found
  sponsorships: number;
  subentries?: number;
  issuersSkipped: number;
}

// Points per factor (SCANNER_AND_AUDITOR.md). Tune after testing on real accounts.
const POINTS = { single: 35, weakMultisig: 20, clawback: 5, authRequired: 5, noMigration: 10 };
const MAX_ISSUERS = 20;
// Measured testnet minimum resource fees in stroops (docs/EVIDENCE.md): add_signer, canary, begin_tighten, finalize_tighten.
export const MEASURED_STEP_FEES_STROOPS = [20055118, 1141119, 1061234, 12467];
const estimatedFeeXlm = () => (MEASURED_STEP_FEES_STROOPS.reduce((a, b) => a + b, 0) / 1e7).toFixed(2);

const short = (s: string) => (s.length > 14 ? `${s.slice(0, 6)}...${s.slice(-6)}` : s);
export const bandOf = (score: number): Severity =>
  score >= 80 ? "critical" : score >= 60 ? "high" : score >= 40 ? "moderate" : score >= 20 ? "low" : "info";

export function scoreClassicAccount(a: ClassicAccount, scannedAtLedger: number, network: Network = "testnet"): ScanResult {
  const factors: RiskFactor[] = [];
  // Payments need the medium threshold: a key that meets it can move the funds, even if admin changes need more.
  const needed = Math.max(a.thresholds.med, 1);
  const thresholds = `thresholds ${a.thresholds.low}/${a.thresholds.med}/${a.thresholds.high}`;
  const active = a.signers.filter((s) => s.weight > 0);
  const soloKey = active.find((s) => s.weight >= needed);

  if (soloKey && soloKey.type === "ed25519_public_key") {
    factors.push({
      id: "single-ed25519-signer", severity: "high", points: POINTS.single,
      title: "One Ed25519 key can move these funds",
      why: "On Stellar the G-address is the Ed25519 public key, so it has been visible since the account was created. A quantum computer powerful enough to break Ed25519 would need only this one key.",
      evidence: [`signer ${short(soloKey.key)} weight ${soloKey.weight}`, thresholds, `${active.length} signer(s) with weight above 0`],
      fix: "Move funds into a Guard Vault that also requires an ML-DSA signature.",
    });
  } else if (!soloKey && active.length > 1 && active.every((s) => s.type === "ed25519_public_key")) {
    factors.push({
      id: "weak-multisig", severity: "moderate", points: POINTS.weakMultisig,
      title: "Several Ed25519 keys control this account",
      why: "Every signer is an Ed25519 key, so a quantum computer powerful enough to break Ed25519 could forge each of them. Needing several keys adds no post-quantum protection.",
      evidence: [...active.map((s) => `signer ${short(s.key)} weight ${s.weight}`), thresholds],
      fix: "Move funds into a Guard Vault that also requires an ML-DSA signature.",
    });
  }

  const clawback = a.balances.filter((b) => b.clawback);
  if (clawback.length) {
    factors.push({
      id: "clawback-asset-held", severity: "low", points: POINTS.clawback,
      title: "Holds an asset with clawback enabled",
      why: "The issuer can reclaim this asset, wherever it is held. This affects how you migrate, not how exposed the key is.",
      evidence: clawback.map((b) => `${b.code}:${short(b.issuer ?? "")} clawback=true`),
      fix: "Check the issuer's terms before moving this asset.",
    });
  }
  const authRequired = a.balances.filter((b) => b.issuer && a.issuers[b.issuer]?.authRequired);
  if (authRequired.length) {
    factors.push({
      id: "auth-required-asset-held", severity: "low", points: POINTS.authRequired,
      title: "Holds an asset whose issuer must approve holders",
      why: "The issuer approves each holder, so a new address may need the issuer's approval before it can receive this asset.",
      evidence: authRequired.map((b) => `${b.code}:${short(b.issuer!)} auth_required=true`),
      fix: "Ask the issuer to authorize the destination before migrating.",
    });
  }

  const blockers: string[] = [];
  for (const b of a.balances) {
    if (b.liquidityPool) blockers.push(`Liquidity pool shares (${b.code}) cannot be moved. Withdraw from the pool first.`);
    else if (!b.authorized) blockers.push(`${b.code}: this account is not authorized to move it.`);
  }
  if (a.sponsorships > 0) blockers.push("This account has sponsorships. Resolve them before migrating.");
  if (blockers.length) {
    factors.push({
      id: "no-migration-path", severity: "moderate", points: POINTS.noMigration,
      title: "Something held here cannot be moved to a vault yet",
      why: "At least one item cannot be transferred to a contract account today, so a full migration is blocked.",
      evidence: blockers, fix: "Resolve the listed items first, or leave those assets behind.",
    });
  }

  const score = Math.min(100, factors.reduce((n, f) => n + f.points, 0));
  // A High finding never reads as Low or Info, whatever the points add up to.
  const serious = factors.some((f) => f.severity === "high" || f.severity === "critical");
  const band: Severity = serious && score < 40 ? "moderate" : bandOf(score);
  const assets: AssetExposure[] = a.balances.map((b) => {
    const issuer = b.issuer ? a.issuers[b.issuer] : null;
    const migratable = b.authorized && !b.liquidityPool;
    return {
      code: b.code, issuer: b.issuer, balance: b.balance, usdValue: null,
      flags: { clawback: b.clawback, authRequired: issuer?.authRequired ?? false, authRevocable: issuer?.authRevocable ?? false },
      migratable,
      ...(b.liquidityPool ? { note: "Liquidity pool shares. Withdraw before migrating." } : !b.authorized ? { note: "Not authorized to move this asset." } : {}),
    };
  });
  const caveats = [
    "Transaction source and fee payer still sign with Ed25519 until SDF's Stage 2 ships (target Q1 2027).",
    "This does not help if the account key is already compromised.",
    "The score is a risk indicator, not a prediction of when quantum attacks will arrive.",
    "Prices are not used, so the value held is not part of the score.",
    `The fee estimate (${estimatedFeeXlm()} XLM) sums measured testnet simulations for add-signer, canary and tightening. It excludes vault deployment and asset transfers.`,
  ];
  if (a.issuersSkipped > 0) caveats.push(`Issuer flags were checked for the first ${MAX_ISSUERS} issuers only; ${a.issuersSkipped} more were not checked.`);
  return {
    address: a.address, kind: "classic", network, score, band, factors, assets,
    migration: { feasible: blockers.length === 0, estimatedFeeXlm: estimatedFeeXlm(), blockers },
    scannedAtLedger, caveats,
  };
}

// ---- Horizon reader -------------------------------------------------------------------------

type Fetch = typeof fetch;
const getJson = async (f: Fetch, url: string): Promise<any | null> => {
  // Retry dropped connections and Horizon's temporary 502/503/504; any other answer is final.
  const res = await retryTransient(async () => {
    const r = await f(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
    if (r.status === 502 || r.status === 503 || r.status === 504) throw new Error(`Horizon answered ${r.status} for ${url}`);
    return r;
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Horizon answered ${res.status} for ${url}`);
  return res.json();
};

export function parseHorizonBalance(b: any): ClassicBalance {
  const locked = Number(b.selling_liabilities ?? 0) > 0 ? { sellingLiabilities: String(b.selling_liabilities) } : {};
  if (b.asset_type === "native") return { ...locked, code: "XLM", issuer: null, balance: String(b.balance), authorized: true, clawback: false, liquidityPool: false };
  if (b.asset_type === "liquidity_pool_shares") {
    return { code: `POOL:${String(b.liquidity_pool_id).slice(0, 8)}`, issuer: null, balance: String(b.balance), authorized: true, clawback: false, liquidityPool: true };
  }
  return {
    ...locked, code: String(b.asset_code), issuer: String(b.asset_issuer), balance: String(b.balance),
    authorized: b.is_authorized !== false, clawback: b.is_clawback_enabled === true, liquidityPool: false,
  };
}

export async function fetchClassicAccount(horizonUrl: string, address: string, f: Fetch = fetch): Promise<ClassicAccount> {
  const base = horizonUrl.replace(/\/$/, "");
  const acct = await getJson(f, `${base}/accounts/${address}`);
  if (!acct) throw new AccountNotFoundError(`${address} does not exist on this network`);
  const balances: ClassicBalance[] = (acct.balances as any[]).map(parseHorizonBalance);
  const issuerIds = [...new Set(balances.map((b) => b.issuer).filter((i): i is string => !!i))];
  const checked = issuerIds.slice(0, MAX_ISSUERS);
  const issuers: Record<string, IssuerFlags | null> = {};
  await Promise.all(checked.map(async (id) => {
    const j = await getJson(f, `${base}/accounts/${id}`);
    issuers[id] = j ? { authRequired: !!j.flags?.auth_required, authRevocable: !!j.flags?.auth_revocable, clawbackEnabled: !!j.flags?.auth_clawback_enabled } : null;
  }));
  const t = acct.thresholds ?? {};
  return {
    address,
    subentries: Number(acct.subentry_count ?? 0),
    thresholds: { low: Number(t.low_threshold ?? 0), med: Number(t.med_threshold ?? 0), high: Number(t.high_threshold ?? 0) },
    signers: (acct.signers as any[]).map((s) => ({ key: String(s.key), weight: Number(s.weight), type: String(s.type) })),
    balances: balances.map((b) => (b.issuer && issuers[b.issuer]?.clawbackEnabled ? { ...b, clawback: true } : b)),
    issuers, sponsorships: Number(acct.num_sponsoring ?? 0) + Number(acct.num_sponsored ?? 0),
    issuersSkipped: issuerIds.length - checked.length,
  };
}

export async function scanAddress(server: rpc.Server, horizonUrl: string, address: string, network: Network = "testnet", f: Fetch = fetch): Promise<ScanResult> {
  const sequence = await latestLedger(server);
  return scoreClassicAccount(await fetchClassicAccount(horizonUrl, address, f), sequence, network);
}

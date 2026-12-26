/**
 * Shared contract between backend and frontend. Change here first, update docs/API.md too.
 * Mirrors docs/API.md. Fixtures in ../fixtures match these types exactly.
 */

export type Network = "testnet" | "mainnet";
export type Severity = "info" | "low" | "moderate" | "high" | "critical";
export type Algorithm = "ed25519" | "ml-dsa-44" | "ml-dsa-65" | "ml-dsa-87";
export type Phase = "Legacy" | "PqAdded" | "CanaryOk" | "Hybrid" | "Strict" | "PqOnly";

/** One explainable input to the score. Every factor must be able to say why. */
export interface RiskFactor {
  id: string;            // stable, e.g. "single-ed25519-signer"
  severity: Severity;
  points: number;        // contribution to the 0-100 score
  title: string;
  why: string;           // plain-English explanation shown in the UI
  evidence: string[];    // raw facts: signer keys, thresholds, asset codes
  fix?: string;          // suggested next step
}

export interface AssetExposure {
  code: string;
  issuer: string | null; // null for native XLM
  balance: string;       // decimal string
  usdValue: string | null;
  flags: { clawback: boolean; authRequired: boolean; authRevocable: boolean };
  migratable: boolean;   // false if flags make a SAC transfer unsafe/impossible
  note?: string;
}

export interface ScanResult {
  address: string;
  kind: "classic" | "contract";
  network: Network;
  score: number;         // 0 (low risk) .. 100 (high risk)
  band: Severity;
  factors: RiskFactor[];
  assets: AssetExposure[];
  migration: { feasible: boolean; estimatedFeeXlm: string; blockers: string[] };
  scannedAtLedger: number;
  /** Always shown in UI: what the score does NOT cover. */
  caveats: string[];
}

export interface AuditFinding {
  id: string;            // rule id from internal/SCANNER_AND_AUDITOR.md, e.g. "BYP-001"
  severity: Severity;
  ruleId: number | null; // context rule involved
  title: string;
  why: string;
  fix?: { description: string; unsignedXdr?: string; removeRuleId?: number };
}

export interface RuleNode {
  id: number;
  name: string;
  contextType: "Default" | "CallContract" | "CreateContract";
  signers: { kind: "classical" | "pq" | "other"; label: string }[];
  policies: string[];
  expiresAtLedger: number | null;
  requiresPq: boolean;   // true only if no authorization path avoids ML-DSA
}

export interface AuditResult {
  contractId: string;
  network: Network;
  protected: boolean;    // true only if there is zero bypass
  rules: RuleNode[];
  findings: AuditFinding[];
  scannedAtLedger: number;
  /** What the Auditor did NOT check or had to assume. Always shown next to the verdict. */
  caveats: string[];
}

export interface MigrationStep {
  index: number;
  kind: "deploy-vault" | "transfer-asset" | "add-pq-signer" | "record-canary" | "begin-tighten" | "finalize-tighten";
  title: string;
  description: string;
  signer: "classic-wallet" | "vault-classical" | "vault-pq" | "vault-both";
  unsignedXdr: string | null;   // null when it depends on an earlier step's result
  estimatedFeeXlm: string;
  irreversible: boolean;
  done: boolean;                // already true on chain
  asset?: string;               // transfer steps: "XLM" or "CODE:ISSUER"
}

export interface MigrationPlan {
  from: string;
  vault: string | null;
  steps: MigrationStep[];
  warnings: string[];
  blockers: string[];           // non-empty means no steps: resolve these first
  network: Network;
  target: Phase;
  scannedAtLedger: number;
}

export interface VaultStatus {
  contractId: string;
  scannedAtLedger: number;
  phase: Phase;
  counts: { classical: number; pq: number };
  canary: { ledger: number; signerId: string } | null;
  pending: { target: Phase; executableAtLedger: number; ledgersRemaining: number } | null;
  signers: { id: string; alg: Algorithm; addedLedger: number }[];
  nextAction: string;     // human-readable hint for the phase tracker
}

export interface ApiError { error: { code: string; message: string } }

/** Turns core results into readable text. Pure functions, no I/O. */
import type { AuditResult, MigrationPlan, Phase, ScanResult, VaultStatus } from "@bulwark/core";

const PHASES: Phase[] = ["Legacy", "PqAdded", "CanaryOk", "Hybrid", "Strict", "PqOnly"];

/** Rule names and asset codes come from the chain: strip control characters so they cannot rewrite the terminal. */
export const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "?");

function wrap(text: string, indent: string, width = 88): string {
  const lines: string[] = [];
  let line = "";
  for (const word of clean(text).split(" ")) {
    if (line && indent.length + line.length + word.length + 1 > width) { lines.push(indent + line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(indent + line);
  return lines.join("\n");
}

const caveats = (items: string[]) => ["", "What this does not cover:", ...items.map((c) => wrap(c, "  "))];

export function formatScan(r: ScanResult): string {
  const out = [`Scan ${r.address}`, `${r.network}, ledger ${r.scannedAtLedger}`, "", `Risk score: ${r.score}/100 (${r.band})`];
  for (const f of [...r.factors].sort((a, b) => b.points - a.points)) {
    out.push("", `[${f.severity}] ${f.points >= 0 ? "+" : ""}${f.points}  ${clean(f.title)}  (${f.id})`, wrap(f.why, "  "));
    for (const e of f.evidence) out.push(wrap(`evidence: ${e}`, "  "));
    if (f.fix) out.push(wrap(`next: ${f.fix}`, "  "));
  }
  if (r.assets.length) {
    out.push("", "Assets:");
    for (const a of r.assets) {
      const flags = [a.flags.clawback && "clawback", a.flags.authRequired && "auth-required", !a.migratable && "cannot migrate"].filter(Boolean);
      out.push(`  ${clean(a.code)}  ${a.balance}${flags.length ? `  [${flags.join(", ")}]` : ""}`);
    }
  }
  out.push("", `Migration: ${r.migration.feasible ? "no blockers found" : "blocked"} (estimated signer and tightening fees ${r.migration.estimatedFeeXlm} XLM)`);
  for (const b of r.migration.blockers) out.push(wrap(`- ${b}`, "  "));
  out.push(...caveats(r.caveats));
  return out.join("\n") + "\n";
}

export function formatAudit(r: AuditResult): string {
  const out = [
    `Audit ${r.contractId}`, `${r.network}, ledger ${r.scannedAtLedger}`, "",
    r.protected ? "Verdict: NO BYPASS FOUND by these rules" : "Verdict: NOT PROTECTED",
    "", "Context rules:",
  ];
  for (const rule of r.rules) {
    const signers = rule.signers.map((s) => clean(s.label)).join(", ") || "none";
    const expiry = rule.expiresAtLedger === null ? "" : `, expires at ledger ${rule.expiresAtLedger}`;
    out.push(`  #${rule.id} "${clean(rule.name)}" (${rule.contextType}${expiry}): ${rule.requiresPq ? "requires ML-DSA" : "ML-DSA NOT required"}`);
    out.push(wrap(`signers: ${signers}`, "     "));
  }
  if (r.findings.length) out.push("", "Findings:");
  for (const f of r.findings) {
    out.push(`  [${f.severity}] ${f.id}${f.ruleId === null ? "" : ` (rule #${f.ruleId})`}  ${clean(f.title)}`, wrap(f.why, "     "));
    if (f.fix) out.push(wrap(`fix: ${f.fix.description}`, "     "));
  }
  out.push(...caveats(r.caveats));
  return out.join("\n") + "\n";
}

export function formatStatus(s: VaultStatus): string {
  const out = [
    `Vault ${s.contractId}`, `testnet, ledger ${s.scannedAtLedger}`, "",
    `Phase: ${PHASES.map((p) => (p === s.phase ? `[${p}]` : p)).join(" > ")}`,
    `Signers: ${s.counts.classical} classical, ${s.counts.pq} post-quantum`,
    ...s.signers.map((x) => `  ${x.alg.padEnd(10)} ${x.id.slice(0, 8)}...${x.id.slice(-4)}  added at ledger ${x.addedLedger}`),
    `Canary: ${s.canary ? `proven at ledger ${s.canary.ledger} by ${s.canary.signerId.slice(0, 8)}...` : "not recorded"}`,
    `Pending: ${s.pending ? `${s.pending.target} at ledger ${s.pending.executableAtLedger} (${s.pending.ledgersRemaining} left)` : "none"}`,
    "", wrap(`Next: ${s.nextAction}`, ""),
  ];
  return out.join("\n") + "\n";
}

export function formatPlan(p: MigrationPlan): string {
  const out = [`Migration plan for ${p.from}`, `${p.network}, ledger ${p.scannedAtLedger}, target ${p.target}`, `Vault: ${p.vault}`];
  if (p.blockers.length) out.push("", "Blocked:", ...p.blockers.map((b) => wrap(b, "  ")));
  let next = true;
  for (const s of p.steps) {
    const tag = s.done ? "done" : next ? "next" : "later";
    if (!s.done) next = false;
    out.push("", `${s.index}. [${tag}] ${clean(s.title)}${s.irreversible ? "  (cannot be undone)" : ""}`);
    if (s.done) continue;
    out.push(wrap(s.description, "     "), `     signs: ${s.signer}, fee: ${s.estimatedFeeXlm === "unknown" ? "known once built" : `about ${s.estimatedFeeXlm} XLM`}`);
    if (s.unsignedXdr) out.push("     unsigned transaction (base64 XDR):", s.unsignedXdr);
  }
  if (p.warnings.length) out.push("", "Warnings:", ...p.warnings.map((w) => wrap(w, "  ")));
  return out.join("\n") + "\n";
}

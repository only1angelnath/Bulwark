/** Argument handling and error mapping. Chain access is injected so this is testable offline. Never signs. */
import { AccountNotFoundError, NotAVaultError, type AuditResult, type ScanResult, type VaultStatus } from "@bulwark/core";
import { StrKey } from "@stellar/stellar-sdk";
import { clean, formatAudit, formatScan, formatStatus } from "./format.js";

export interface Deps {
  scan: (address: string) => Promise<ScanResult>;
  audit: (contractId: string) => Promise<AuditResult>;
  status: (contractId: string) => Promise<VaultStatus>;
}
/** Exit codes: 0 done, 1 audit says not protected, 2 usage or read error. */
export interface Output { code: 0 | 1 | 2; out: string; err: string }

export const USAGE = `bulwark: quantum-readiness checks for Stellar (testnet, read-only, unaudited)

  bulwark scan <G address>      risk score for a classic account
  bulwark audit <C contract>    find paths that do not need ML-DSA (OpenZeppelin smart accounts)
  bulwark status <C contract>   Guard Vault phase, signers, canary, timelock

  --json    print the raw result
  Exit codes: 0 ok, 1 audit says not protected, 2 error
`;

const fail = (message: string): Output => ({ code: 2, out: "", err: `${clean(message)}\n` });

export async function run(argv: string[], deps: Deps): Promise<Output> {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) return { code: argv.length ? 0 : 2, out: USAGE, err: "" };
  const json = argv.includes("--json");
  const [command, id, ...rest] = argv.filter((a) => a !== "--json");
  if (command === "plan") return fail("plan is not built yet (migration planner, BE-13).");
  if (command !== "scan" && command !== "audit" && command !== "status") return fail(`Unknown command: ${command}. Try --help.`);
  if (!id || rest.length) return fail(`Usage: bulwark ${command} <address> [--json]`);

  if (command === "scan" && !StrKey.isValidEd25519PublicKey(id)) {
    return fail(StrKey.isValidContract(id) ? "Contract accounts are checked with the Auditor: bulwark audit <id>." : "Expected a Stellar address starting with G.");
  }
  if (command !== "scan" && !StrKey.isValidContract(id)) return fail("Expected a contract id starting with C.");

  const print = <T>(value: T, format: (v: T) => string) => (json ? JSON.stringify(value, null, 2) + "\n" : format(value));
  try {
    if (command === "scan") return { code: 0, out: print(await deps.scan(id), formatScan), err: "" };
    if (command === "status") return { code: 0, out: print(await deps.status(id), formatStatus), err: "" };
    const result = await deps.audit(id);
    return { code: result.protected ? 0 : 1, out: print(result, formatAudit), err: "" };
  } catch (e) {
    if (e instanceof NotAVaultError) return fail("This address does not answer like a Guard Vault.");
    if (e instanceof AccountNotFoundError) return fail("This account does not exist on testnet. It may not be funded yet.");
    return fail(`Could not read the chain. Try again. (${e instanceof Error ? e.message : String(e)})`);
  }
}

/** Argument handling and error mapping. Chain access is injected so this is testable offline. Only `migrate --yes` signs. */
import { AccountNotFoundError, NotAVaultError, PlanRequestError, parsePlanRequest, type AuditResult, type MigrationPlan, type PlanRequest, type ScanResult, type VaultStatus } from "@bulwark/core";
import { StrKey } from "@stellar/stellar-sdk";
import { clean, formatAudit, formatPlan, formatScan, formatStatus } from "./format.js";
import { runVault, type VaultDeps } from "./vault-commands.js";

export interface Deps {
  scan: (address: string) => Promise<ScanResult>;
  audit: (contractId: string) => Promise<AuditResult>;
  status: (contractId: string) => Promise<VaultStatus>;
  plan: (request: PlanRequest) => Promise<MigrationPlan>;
  /** Reads a public key file. */
  readText: (path: string) => string;
  vault?: VaultDeps;
}
/** Exit codes: 0 done, 1 audit says not protected or plan is blocked, 2 usage or read error. */
export interface Output { code: 0 | 1 | 2; out: string; err: string }

export const USAGE = `bulwark: quantum-readiness checks for Stellar (testnet only, unaudited)

  bulwark scan <G address>      risk score for a classic account
  bulwark audit <C contract>    find paths that do not need ML-DSA (OpenZeppelin smart accounts)
  bulwark status <C contract>   Guard Vault phase, signers, canary, timelock

  bulwark plan <G address>      steps to move into a vault, with the next unsigned transaction
      --pq-key <file>      your ML-DSA-65 PUBLIC key (hex or base64)
      --spare-key <file>   a second ML-DSA-65 public key
      --target Hybrid      stop at Hybrid (default Strict)

  bulwark keygen <folder>       new funded testnet account and ML-DSA keys, saved locally
  bulwark migrate <folder>      show the plan for those keys; add --yes to sign and run it

  --json    print the raw result
  Exit codes: 0 ok, 1 not protected or plan blocked, 2 error
`;

const fail = (message: string): Output => ({ code: 2, out: "", err: `${clean(message)}\n` });

export async function run(argv: string[], deps: Deps): Promise<Output> {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) return { code: argv.length ? 0 : 2, out: USAGE, err: "" };
  if (argv[0] === "keygen" || argv[0] === "migrate") return runVault(argv, deps);
  const json = argv.includes("--json");
  const args = argv.filter((a) => a !== "--json");
  const options: Record<string, string> = {};
  if (args[0] === "plan") {
    for (const flag of ["--pq-key", "--spare-key", "--target"]) {
      const i = args.indexOf(flag);
      if (i < 0) continue;
      const value = args[i + 1];
      if (!value) return fail(`${flag} needs a value.`);
      options[flag] = value;
      args.splice(i, 2);
    }
  }
  const [command, id, ...rest] = args;
  if (command !== "scan" && command !== "audit" && command !== "status" && command !== "plan") return fail(`Unknown command: ${command}. Try --help.`);
  if (!id || rest.length) return fail(`Usage: bulwark ${command} <address> [--json]`);

  if ((command === "scan" || command === "plan") && !StrKey.isValidEd25519PublicKey(id)) {
    return fail(StrKey.isValidContract(id) ? "Contract accounts are checked with the Auditor: bulwark audit <id>." : "Expected a Stellar address starting with G.");
  }
  if (command !== "scan" && command !== "plan" && !StrKey.isValidContract(id)) return fail("Expected a contract id starting with C.");

  const print = <T>(value: T, format: (v: T) => string) => (json ? JSON.stringify(value, null, 2) + "\n" : format(value));
  try {
    if (command === "scan") return { code: 0, out: print(await deps.scan(id), formatScan), err: "" };
    if (command === "plan") {
      const key = (flag: string) => (options[flag] ? deps.readText(options[flag]).trim() : undefined);
      const plan = await deps.plan(parsePlanRequest({ from: id, pqPublicKey: key("--pq-key"), sparePqPublicKey: key("--spare-key"), target: options["--target"] }));
      return { code: plan.blockers.length ? 1 : 0, out: print(plan, formatPlan), err: "" };
    }
    if (command === "status") return { code: 0, out: print(await deps.status(id), formatStatus), err: "" };
    const result = await deps.audit(id);
    return { code: result.protected ? 0 : 1, out: print(result, formatAudit), err: "" };
  } catch (e) {
    if (e instanceof PlanRequestError) return fail(e.message);
    if (e instanceof NotAVaultError) return fail("This address does not answer like a Guard Vault.");
    if (e instanceof AccountNotFoundError) return fail("This account does not exist on testnet. It may not be funded yet.");
    return fail(`Could not read the chain. Try again. (${e instanceof Error ? e.message : String(e)})`);
  }
}

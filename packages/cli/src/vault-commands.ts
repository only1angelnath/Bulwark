/** `keygen` and `migrate`: the only commands that handle secrets. Testnet only. */
import { parsePlanRequest, type MigrationPlan, type PlanRequest, type VaultSigners } from "@bulwark/core";
import { clean, formatPlan } from "./format.js";
import type { Deps, Output } from "./run.js";

export interface VaultDeps {
  keygen: (dir: string) => Promise<string>;
  loadKeys: (dir: string) => VaultSigners;
  migrate: (request: PlanRequest, signers: VaultSigners) => Promise<{ plan: MigrationPlan }>;
}

const done = (out: string): Output => ({ code: 0, out, err: "" });
const fail = (message: string): Output => ({ code: 2, out: "", err: `${clean(message)}\n` });

export async function runVault(argv: string[], deps: Deps): Promise<Output> {
  const yes = argv.includes("--yes");
  const [command, dir, ...rest] = argv.filter((a) => a !== "--yes");
  if (!dir || rest.length || !deps.vault) return fail(`Usage: bulwark ${command} <folder>${command === "migrate" ? " [--yes]" : ""}`);
  try {
    if (command === "keygen") {
      const address = await deps.vault.keygen(dir);
      return done(`Testnet account ${address} created and funded.\nKeys are in ${clean(dir)}. Keep that folder private.\nNext: bulwark migrate ${clean(dir)}\n`);
    }
    const signers = deps.vault.loadKeys(dir);
    const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
    const request = parsePlanRequest({
      from: signers.wallet.publicKey(),
      pqPublicKey: hex(signers.main.publicKey),
      sparePqPublicKey: signers.spare && hex(signers.spare.publicKey),
    });
    if (!yes) {
      const plan = await deps.plan(request);
      return { code: plan.blockers.length ? 1 : 0, out: `${formatPlan(plan)}\nNothing was signed. To run it (some steps cannot be undone): bulwark migrate ${clean(dir)} --yes\n`, err: "" };
    }
    const { plan } = await deps.vault.migrate(request, signers);
    return done(`\nDone. Vault ${plan.vault} is set up.\nCheck it: bulwark status ${plan.vault}\n`);
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }
}

/** A local testnet key folder for `keygen` and `migrate`. One file, owner-only, never inside a git repo. */
import { pqKeyFromSeed, type VaultSigners } from "@bulwark/core";
import { Keypair } from "@stellar/stellar-sdk";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const FILE = "bulwark-testnet-keys.json";
export class KeyFileError extends Error {}

function insideGitRepo(dir: string): boolean {
  for (let d = dir; ; d = dirname(d)) {
    if (existsSync(join(d, ".git"))) return true;
    if (dirname(d) === d) return false;
  }
}

/** Creates the folder and returns the new account's public address. Never overwrites keys. */
export function createKeys(dir: string): string {
  const full = resolve(dir);
  if (insideGitRepo(full)) throw new KeyFileError("Choose a folder outside any git repository, so keys cannot be committed.");
  const path = join(full, FILE);
  if (existsSync(path)) throw new KeyFileError(`${path} already exists. Keys are never overwritten.`);
  mkdirSync(full, { recursive: true, mode: 0o700 });
  const wallet = Keypair.random();
  const seed = () => randomBytes(32).toString("hex");
  writeFileSync(path, JSON.stringify({ network: "testnet", walletSecret: wallet.secret(), pqSeed: seed(), sparePqSeed: seed() }, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  return wallet.publicKey();
}

export function loadKeys(dir: string): VaultSigners {
  const path = join(resolve(dir), FILE);
  if (!existsSync(path)) throw new KeyFileError(`No keys at ${path}. Run: bulwark keygen <folder>`);
  try {
    const k = JSON.parse(readFileSync(path, "utf8"));
    const pq = (hex: string) => pqKeyFromSeed(Buffer.from(hex, "hex"));
    if (k.network !== "testnet") throw new Error("not testnet");
    return { wallet: Keypair.fromSecret(k.walletSecret), main: pq(k.pqSeed), spare: pq(k.sparePqSeed) };
  } catch {
    // The parse error could echo file contents, so it is not repeated here.
    throw new KeyFileError(`Could not read the keys in ${path}.`);
  }
}

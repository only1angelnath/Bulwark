/** Encrypted recovery file for the two ML-DSA seeds. PBKDF2-SHA256 and AES-256-GCM through Web Crypto. */
import { pqKeyFromSeed, type PqKey } from "./signing.js";

const ITERATIONS = 600_000;
export const MIN_PASSPHRASE = 12;
export class RecoveryError extends Error {}
export interface RecoveryKeys { main: PqKey; spare: PqKey }

const text = new TextEncoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
/** Ties the ciphertext to one testnet account, so the header cannot be edited. */
const bound = (wallet: string) => text.encode(`bulwark-recovery:1:testnet:${wallet}`);

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const { subtle } = globalThis.crypto;
  const base = await subtle.importKey("raw", text.encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function createRecovery(wallet: string, passphrase: string): Promise<string> {
  if (passphrase.length < MIN_PASSPHRASE) throw new RecoveryError(`Use a passphrase of at least ${MIN_PASSPHRASE} characters.`);
  const salt = random(16);
  const iv = random(12);
  const plain = text.encode(JSON.stringify({ main: b64(random(32)), spare: b64(random(32)) }));
  const key = await deriveKey(passphrase, salt, ITERATIONS);
  const data = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: bound(wallet) }, key, plain));
  return JSON.stringify({ format: "bulwark-recovery", version: 1, network: "testnet", wallet, iterations: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(data) }, null, 2);
}

export async function openRecovery(file: string, passphrase: string, wallet: string): Promise<RecoveryKeys> {
  let f: any;
  try { f = JSON.parse(file); } catch { throw new RecoveryError("This is not a Bulwark recovery file."); }
  if (f?.format !== "bulwark-recovery" || f.version !== 1 || f.network !== "testnet") throw new RecoveryError("This is not a Bulwark testnet recovery file.");
  if (f.wallet !== wallet) throw new RecoveryError("This recovery file belongs to a different wallet account.");
  if (!Number.isInteger(f.iterations) || f.iterations < ITERATIONS || f.iterations > 5_000_000) throw new RecoveryError("The recovery file settings are not accepted.");
  try {
    const key = await deriveKey(passphrase, unb64(f.salt), f.iterations);
    const plain = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(f.iv), additionalData: bound(wallet) }, key, unb64(f.data));
    const seeds = JSON.parse(new TextDecoder().decode(plain));
    return { main: pqKeyFromSeed(unb64(seeds.main)), spare: pqKeyFromSeed(unb64(seeds.spare)) };
  } catch {
    throw new RecoveryError("Wrong passphrase, or the file was changed.");
  }
}

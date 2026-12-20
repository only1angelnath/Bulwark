// On-chain smoke test for the ML-DSA verifier (read-only simulation, no fees).
// Uses a throwaway in-memory seed; nothing secret is printed or stored.
// A "rejection" only counts if the chain/host rejected it. CLI or network
// errors are reported as FAIL, never as a pass.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const cfg = JSON.parse(readFileSync(new URL("../deployments/testnet-verifier.json", import.meta.url), "utf8"));
const id: string = cfg.mldsa65Verifier;
const ctx = new TextEncoder().encode(cfg.ctx);
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

const kp = ml_dsa65.keygen(randomBytes(32));
const hash = randomBytes(32);
const sig = ml_dsa65.sign(hash, kp.secretKey, { context: ctx });
const keyData = createHash("sha256").update(kp.publicKey).digest();
const sigData = Buffer.concat([kp.publicKey, sig]);

function call(h: Buffer, kd: Buffer, sd: Buffer): string {
  try {
    const out = execFileSync("stellar", [
      "contract", "invoke", "--id", id, "--source-account", "bulwark-dev", "--network", "testnet", "--send=no",
      "--", "verify", "--hash", JSON.stringify(hex(h)), "--key_data", JSON.stringify(hex(kd)), "--sig_data", JSON.stringify(hex(sd)),
    ], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 24 });
    return out.trim().split("\n").pop() ?? "";
  } catch (e: any) {
    const lines = String(e.stderr ?? e.message).split("\n").map((l) => l.trim()).filter(Boolean);
    const msg = lines.find((l) => /HostError|Error\(|trap|invalid|resolve|JSON|unexpected/i.test(l)) ?? lines[0] ?? "error";
    return `ERR ${msg.slice(0, 160)}`;
  }
}
const hostRejected = (r: string) => r.startsWith("ERR") && /HostError|Error\(|trap/i.test(r) && !/JSON|resolve|unexpected|usage/i.test(r);

const flipped = Buffer.from(sigData);
flipped[1952 + 10] ^= 1;
const otherKd = createHash("sha256").update(ml_dsa65.keygen(randomBytes(32)).publicKey).digest();

const cases: [string, string, (r: string) => boolean][] = [
  ["valid signature accepted", call(Buffer.from(hash), keyData, sigData), (r) => r === "true"],
  ["bit-flipped signature rejected by host", call(Buffer.from(hash), keyData, flipped), hostRejected],
  ["key hash does not match pk -> false", call(Buffer.from(hash), otherKd, sigData), (r) => r === "false"],
];
let ok = true;
for (const [name, res, pass] of cases) {
  const p = pass(res);
  ok &&= p;
  console.log(`${p ? "PASS" : "FAIL"}  ${name}  ->  ${res}`);
}
console.log(`verifier ${id}`);
process.exit(ok ? 0 : 1);

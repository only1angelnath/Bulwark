/**
 * Explains what a past Soroban transaction actually charged, from its on-chain metadata:
 * non-refundable fee, refundable fee, rent fee, and every ledger-entry TTL it extended.
 *   npm run tx-fee -- <txHash> [<txHash> ...]
 * Read-only. Testnet by default (STELLAR_RPC_URL to override).
 */
import { createHash } from "node:crypto";
import { rpc, xdr } from "@stellar/stellar-sdk";

const server = new rpc.Server(process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org");
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
const xlm = (v: bigint) => (Number(v) / 1e7).toFixed(4);
const keyHash = (k: xdr.LedgerKey) => createHash("sha256").update(Buffer.from(k.toXDR("base64"), "base64")).digest("hex");

function describeKey(k: xdr.LedgerKey): string {
  if (k.type === "contractCode") return "contractCode (the Wasm)";
  if (k.type === "contractData") return `contractData:${k.contractData.key.type}`;
  return k.type;
}

async function one(hash: string) {
  const r = await server.getTransaction(hash);
  if (r.status !== rpc.Api.GetTransactionStatus.SUCCESS) { console.log(`${hash}: status ${r.status}`); return; }
  const meta = r.resultMetaXdr;
  if (meta.type !== "v3" && meta.type !== "v4") { console.log(`${hash}: unsupported meta ${meta.type}`); return; }
  const body = meta.type === "v3" ? meta.v3 : meta.v4;
  const sm = body.sorobanMeta;
  console.log(`\n=== ${hash}  (ledger ${r.ledger}) ===`);
  const ext = sm ? (sm.ext as { type: string; v1?: { totalNonRefundableResourceFeeCharged: bigint; totalRefundableResourceFeeCharged: bigint; rentFeeCharged: bigint } }) : undefined;
  if (ext?.type === "v1" && ext.v1) {
    const v = ext.v1;
    console.log(`non-refundable resource fee : ${xlm(v.totalNonRefundableResourceFeeCharged)} XLM`);
    console.log(`refundable resource fee     : ${xlm(v.totalRefundableResourceFeeCharged)} XLM  (includes rent)`);
    console.log(`  of which RENT charged     : ${xlm(v.rentFeeCharged)} XLM`);
  } else console.log("(no fee breakdown in meta)");

  // label TTL entries by hashing the footprint keys from the envelope
  const labels = new Map<string, string>();
  const env = r.envelopeXdr;
  const tx = env.type === "envelopeTypeTx" ? env.v1.tx : undefined; // our txs are plain v1 envelopes
  const data = tx && tx.ext.type === "sorobanData" ? tx.ext.sorobanData : undefined;
  if (data) for (const k of [...data.resources.footprint.readOnly, ...data.resources.footprint.readWrite]) labels.set(keyHash(k), describeKey(k));

  const changes = [...body.txChangesBefore, ...body.operations.flatMap((o) => (o as { changes: xdr.LedgerEntryChange[] }).changes), ...body.txChangesAfter];
  const ttl = new Map<string, { before?: number; after?: number }>();
  for (const c of changes) {
    if (c.type === "ledgerEntryRemoved") continue;
    const e = c.value; if (e.data.type !== "ttl") continue;
    const h = hex(e.data.ttl.keyHash.toBytes()), cur = ttl.get(h) ?? {};
    if (c.type === "ledgerEntryState") cur.before = e.data.ttl.liveUntilLedgerSeq; else cur.after = e.data.ttl.liveUntilLedgerSeq;
    ttl.set(h, cur);
  }
  console.log(`ledger of this tx: ${r.ledger}. TTL entries touched (live-until ledger):`);
  console.table([...ttl.entries()].map(([h, v]) => ({
    entry: labels.get(h) ?? h.slice(0, 12) + "…", before: v.before ?? "(new)", after: v.after ?? "", added: v.before !== undefined && v.after !== undefined ? v.after - v.before : (v.after ?? 0) - r.ledger,
  })));
}
const hashes = process.argv.slice(2);
if (!hashes.length) { console.error("usage: npm run tx-fee -- <txHash> [...]"); process.exit(1); }
(async () => { for (const h of hashes) await one(h); })().catch((e) => { console.error("FAILED:", e instanceof Error ? e.message : e); process.exit(1); });

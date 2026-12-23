import { TESTNET_AUDIT_CONFIG, auditSmartAccount, planMigration, readVaultStatus, scanAddress, testnetPlanChain } from "@bulwark/core";
import { serve } from "@hono/node-server";
import { rpc } from "@stellar/stellar-sdk";
import { createApp } from "./app.js";

// A public address only, used as the simulation source.
const source = process.env.SOURCE_ADDRESS ?? "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const url = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const server = new rpc.Server(url, { allowHttp: url.startsWith("http://") });
const horizon = process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";
const port = Number(process.env.API_PORT ?? 8787);

const app = createApp({
  audit: (id) => auditSmartAccount(server, source, id, TESTNET_AUDIT_CONFIG),
  vaultStatus: (id) => readVaultStatus(server, source, id),
  scan: (address) => scanAddress(server, horizon, address),
  plan: (request) => planMigration(testnetPlanChain(server, horizon), request),
});
serve({ fetch: app.fetch, port });
console.log(`bulwark api on :${port} (audit, vault status, scan and migration plan: live testnet)`);

import { TESTNET_AUDIT_CONFIG, auditSmartAccount, readVaultStatus } from "@bulwark/core";
import { serve } from "@hono/node-server";
import { rpc } from "@stellar/stellar-sdk";
import { createApp } from "./app.js";

// A public address only, used as the simulation source.
const source = process.env.SOURCE_ADDRESS ?? "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const url = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const server = new rpc.Server(url, { allowHttp: url.startsWith("http://") });
const port = Number(process.env.API_PORT ?? 8787);

const app = createApp({
  audit: (id) => auditSmartAccount(server, source, id, TESTNET_AUDIT_CONFIG),
  vaultStatus: (id) => readVaultStatus(server, source, id),
});
serve({ fetch: app.fetch, port });
console.log(`bulwark api on :${port} (audit and vault status: live testnet; scan: fixtures)`);

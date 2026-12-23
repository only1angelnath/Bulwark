/** The app wired to live testnet. Shared by the local server and the hosted function. */
import { TESTNET_AUDIT_CONFIG, auditSmartAccount, planMigration, readVaultStatus, scanAddress, testnetPlanChain } from "@bulwark/core";
import { rpc } from "@stellar/stellar-sdk";
import { createApp } from "./app.js";

// A public address only, used as the simulation source.
const source = process.env.SOURCE_ADDRESS ?? "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const url = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const server = new rpc.Server(url, { allowHttp: url.startsWith("http://") });
const horizon = process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export const app = createApp({
  audit: (id) => auditSmartAccount(server, source, id, TESTNET_AUDIT_CONFIG),
  vaultStatus: (id) => readVaultStatus(server, source, id),
  scan: (address) => scanAddress(server, horizon, address),
  plan: (request) => planMigration(testnetPlanChain(server, horizon), request),
});

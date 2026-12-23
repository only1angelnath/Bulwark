#!/usr/bin/env node
/** Wiring only: live testnet readers from core. The CLI is also the fallback demo. */
import { TESTNET_AUDIT_CONFIG, auditSmartAccount, planMigration, readVaultStatus, scanAddress, testnetPlanChain } from "@bulwark/core";
import { rpc } from "@stellar/stellar-sdk";
import { readFileSync } from "node:fs";
import { run } from "./run.js";

// A public address only, used as the simulation source.
const source = process.env.SOURCE_ADDRESS ?? "GB6FJMRNSBQY6OOTILLK53AVUQF6DTQFIDNOISO3TMH366BB3XZ576IG";
const url = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
const horizon = process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";
const server = new rpc.Server(url, { allowHttp: url.startsWith("http://") });

const result = await run(process.argv.slice(2), {
  scan: (address) => scanAddress(server, horizon, address),
  audit: (id) => auditSmartAccount(server, source, id, TESTNET_AUDIT_CONFIG),
  status: (id) => readVaultStatus(server, source, id),
  plan: (request) => planMigration(testnetPlanChain(server, horizon), request),
  readText: (path) => readFileSync(path, "utf8"),
});
process.stdout.write(result.out);
process.stderr.write(result.err);
process.exitCode = result.code;

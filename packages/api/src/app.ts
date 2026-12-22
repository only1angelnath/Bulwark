/** HTTP wiring only: validation, caching, error mapping. The API never signs and never sees keys. */
import { readFileSync } from "node:fs";
import { NotAVaultError, type AuditResult, type VaultStatus } from "@bulwark/core";
import { StrKey } from "@stellar/stellar-sdk";
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";

export interface Deps {
  audit: (contractId: string) => Promise<AuditResult>;
  vaultStatus: (contractId: string) => Promise<VaultStatus>;
}

const CACHE_MS = 5_000;
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../../core/fixtures/${name}`, import.meta.url), "utf8"));
const fail = (c: Context, status: 400 | 404 | 502, code: string, message: string) => c.json({ error: { code, message } }, status);

export function createApp(deps: Deps) {
  const app = new Hono();
  const cache = new Map<string, { until: number; value: unknown }>();
  app.use("*", cors());
  app.get("/health", (c) => c.json({ ok: true }));

  /** Shared by the read endpoints that take a contract id. */
  const contractRoute = (key: string, read: (id: string) => Promise<unknown>) => async (c: Context) => {
    const id = c.req.param("id") ?? "";
    if (!StrKey.isValidContract(id)) return fail(c, 400, "BAD_ADDRESS", "Expected a contract id starting with C.");
    if ((c.req.query("network") ?? "testnet") !== "testnet") return fail(c, 400, "UNSUPPORTED_NETWORK", "Only testnet is supported.");
    const k = `${key}:${id}`;
    const hit = cache.get(k);
    if (hit && hit.until > Date.now()) return c.json(hit.value);
    try {
      const value = await read(id);
      if (cache.size >= 500) cache.clear();
      cache.set(k, { until: Date.now() + CACHE_MS, value });
      return c.json(value);
    } catch (e) {
      if (e instanceof NotAVaultError) return fail(c, 404, "NOT_A_VAULT", "This address does not answer like a Guard Vault.");
      console.error(`${key} failed:`, e);
      return fail(c, 502, "RPC_UNAVAILABLE", "Could not read the chain. Try again.");
    }
  };
  app.get("/audit/:id", contractRoute("audit", deps.audit));
  app.get("/vault/:id/status", contractRoute("vault", deps.vaultStatus));

  // Still a fixture, and labelled as such.
  app.get("/scan/:addr", (c) => c.json({ ...fixture("scan.example.json"), address: c.req.param("addr") }, 200, { "x-bulwark-fixture": "true" }));
  return app;
}

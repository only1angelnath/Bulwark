/** HTTP wiring only: validation, caching, error mapping. The API never signs and never sees keys. */
import { AccountNotFoundError, NotAVaultError, PlanRequestError, parsePlanRequest, type AuditResult, type MigrationPlan, type PlanRequest, type ScanResult, type VaultStatus } from "@bulwark/core";
import { StrKey } from "@stellar/stellar-sdk";
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";

export interface Deps {
  audit: (contractId: string) => Promise<AuditResult>;
  vaultStatus: (contractId: string) => Promise<VaultStatus>;
  scan: (address: string) => Promise<ScanResult>;
  plan: (request: PlanRequest) => Promise<MigrationPlan>;
}

type Rejection = { code: string; message: string } | null;
const CACHE_MS = 5_000;
const fail = (c: Context, status: 400 | 404 | 502, code: string, message: string) => c.json({ error: { code, message } }, status);

const contractId = (id: string): Rejection => (StrKey.isValidContract(id) ? null : { code: "BAD_ADDRESS", message: "Expected a contract id starting with C." });
const classicAddress = (id: string): Rejection =>
  StrKey.isValidEd25519PublicKey(id) ? null
  : StrKey.isValidContract(id) ? { code: "UNSUPPORTED_ADDRESS", message: "Contract accounts are checked with the Auditor: use /audit/:id." }
  : { code: "BAD_ADDRESS", message: "Expected a Stellar address starting with G." };

export function createApp(deps: Deps) {
  const app = new Hono();
  const cache = new Map<string, { until: number; value: unknown }>();
  // The hosted web app is same-origin, so only local development needs CORS.
  app.use("*", cors({ origin: (o) => (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? o : null) }));
  app.get("/health", (c) => c.json({ ok: true }));
  // Best effort: counts live in one server instance.
  const seen = new Map<string, { until: number; count: number }>();
  app.use("*", async (c, next) => {
    const ip = c.req.header("x-real-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const now = Date.now();
    let entry = seen.get(ip);
    if (!entry || entry.until <= now) {
      if (seen.size >= 5_000) seen.clear();
      entry = { until: now + 60_000, count: 0 };
      seen.set(ip, entry);
    }
    if (++entry.count > 60) return c.json({ error: { code: "RATE_LIMITED", message: "Too many requests. Wait a minute." } }, 429);
    await next();
  });

  /** Shared by every read endpoint: validate, check the network, cache briefly, map errors. */
  const route = (key: string, validate: (id: string) => Rejection, read: (id: string) => Promise<unknown>) => async (c: Context) => {
    const id = c.req.param("id") ?? "";
    const bad = validate(id);
    if (bad) return fail(c, 400, bad.code, bad.message);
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
      if (e instanceof AccountNotFoundError) return fail(c, 404, "ACCOUNT_NOT_FOUND", "This account does not exist on testnet. It may not be funded yet.");
      console.error(`${key} failed:`, e);
      return fail(c, 502, "RPC_UNAVAILABLE", "Could not read the chain. Try again.");
    }
  };
  app.get("/audit/:id", route("audit", contractId, deps.audit));
  app.get("/vault/:id/status", route("vault", contractId, deps.vaultStatus));
  app.get("/scan/:id", route("scan", classicAddress, deps.scan));
  app.post("/migrate/plan", async (c) => {
    if ((c.req.query("network") ?? "testnet") !== "testnet") return fail(c, 400, "UNSUPPORTED_NETWORK", "Only testnet is supported.");
    const text = await c.req.text();
    if (text.length > 20_000) return fail(c, 400, "BAD_REQUEST", "Request body is too large.");
    let body: unknown;
    try { body = JSON.parse(text); } catch { return fail(c, 400, "BAD_REQUEST", "Expected a JSON body."); }
    try {
      return c.json(await deps.plan(parsePlanRequest(body)));
    } catch (e) {
      if (e instanceof PlanRequestError) return fail(c, 400, "BAD_REQUEST", e.message);
      if (e instanceof AccountNotFoundError) return fail(c, 404, "ACCOUNT_NOT_FOUND", "This account does not exist on testnet. It may not be funded yet.");
      console.error("plan failed:", e);
      return fail(c, 502, "RPC_UNAVAILABLE", "Could not read the chain. Try again.");
    }
  });
  return app;
}

/** HTTP wiring only: validation, caching, error mapping. The API never signs and never sees keys. */
import { readFileSync } from "node:fs";
import { StrKey } from "@stellar/stellar-sdk";
import type { AuditResult } from "@bulwark/core";
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";

export interface Deps { audit: (contractId: string) => Promise<AuditResult> }

const CACHE_MS = 5_000;
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../../core/fixtures/${name}`, import.meta.url), "utf8"));
const fail = (c: Context, status: 400 | 502, code: string, message: string) => c.json({ error: { code, message } }, status);

export function createApp(deps: Deps) {
  const app = new Hono();
  const cache = new Map<string, { until: number; result: AuditResult }>();
  app.use("*", cors());
  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/audit/:contractId", async (c) => {
    const id = c.req.param("contractId");
    if (!StrKey.isValidContract(id)) return fail(c, 400, "BAD_ADDRESS", "Expected a contract id starting with C.");
    if ((c.req.query("network") ?? "testnet") !== "testnet") return fail(c, 400, "UNSUPPORTED_NETWORK", "Only testnet is supported.");
    const hit = cache.get(id);
    if (hit && hit.until > Date.now()) return c.json(hit.result);
    try {
      const result = await deps.audit(id);
      if (cache.size >= 500) cache.clear();
      cache.set(id, { until: Date.now() + CACHE_MS, result });
      return c.json(result);
    } catch (e) {
      console.error("audit failed:", e);
      return fail(c, 502, "RPC_UNAVAILABLE", "Could not read the chain. Try again.");
    }
  });

  // Still fixtures, and labelled as such.
  const mock = (c: Context, body: object) => c.json(body, 200, { "x-bulwark-fixture": "true" });
  app.get("/scan/:addr", (c) => mock(c, { ...fixture("scan.example.json"), address: c.req.param("addr") }));
  app.get("/vault/:id/status", (c) => mock(c, { ...fixture("vault-status.example.json"), contractId: c.req.param("id") }));
  return app;
}

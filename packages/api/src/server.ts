// Day 1: serve fixtures so John can build against real shapes immediately.
// Replace each handler with the real implementation from @bulwark/core as it lands.
import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { readFileSync } from "node:fs";

const fx = (n: string) =>
  JSON.parse(readFileSync(new URL(`../../core/fixtures/${n}`, import.meta.url), "utf8"));

const app = new Hono();
app.use("*", cors());
app.get("/health", (c) => c.json({ ok: true }));
app.get("/scan/:addr", (c) => c.json({ ...fx("scan.example.json"), address: c.req.param("addr") }));
app.get("/vault/:id/status", (c) => c.json({ ...fx("vault-status.example.json"), contractId: c.req.param("id") }));
// TODO: GET /audit/:contractId, POST /migrate/plan

serve({ fetch: app.fetch, port: Number(process.env.API_PORT ?? 8787) });
console.log("bulwark api (FIXTURE MODE) on :" + (process.env.API_PORT ?? 8787));

// Vercel function: the read-only API under /api. packages/api is compiled by vercel.json first.
import { Hono } from "hono";
import { app } from "../packages/api/dist/live.js";

const root = new Hono().route("/api", app);
export default { fetch: (request) => root.fetch(request) };

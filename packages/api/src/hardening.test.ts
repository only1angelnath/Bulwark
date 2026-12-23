import { describe, expect, it } from "vitest";
import { createApp, type Deps } from "./app.js";

const app = () => createApp({} as Deps);

describe("public API limits", () => {
  it("allows cross-origin reads from local development only", async () => {
    const from = async (origin: string) => (await app().request("/health", { headers: { origin } })).headers.get("access-control-allow-origin");
    expect(await from("http://localhost:5173")).toBe("http://localhost:5173");
    expect(await from("https://elsewhere.example")).toBeNull();
  });
  it("limits one client, not another", async () => {
    const a = app();
    const hit = async (ip: string) => (await a.request("/scan/bad", { headers: { "x-real-ip": ip } })).status;
    for (let i = 0; i < 60; i++) expect(await hit("1.1.1.1")).toBe(400);
    expect(await hit("1.1.1.1")).toBe(429);
    expect(await hit("2.2.2.2")).toBe(400);
  });
});

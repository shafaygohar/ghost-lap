import type { FastifyInstance } from "fastify";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/buildApp.ts";
import { LIMITS } from "../src/config.ts";
import type { Database } from "../src/database.ts";

const GAME = "http://localhost:5173";
const working: Database = { query: async () => ({ rows: [] }) };
const broken: Database = {
  query: async () => {
    throw new Error("secret database details");
  },
};

describe("the server", () => {
  it("says that it works", async () => {
    const app = await buildApp({ database: working, gameAddress: GAME, checkGoogle: async () => null });
    const answer = await app.inject("/health");
    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ ok: true });
  });

  it("says so if the database is down, without giving away details", async () => {
    const app = await buildApp({ database: broken, gameAddress: GAME, checkGoogle: async () => null, logLevel: "silent" });
    const answer = await app.inject("/health");
    expect(answer.statusCode).toBe(503);
    expect(answer.body).not.toContain("secret");
  });

  it("only lets the game's own website read its answers", async () => {
    const app = await buildApp({ database: working, gameAddress: GAME, checkGoogle: async () => null });
    const answer = await app.inject({ url: "/health", headers: { origin: "https://example.com" } });
    expect(answer.headers["access-control-allow-origin"]).toBe(GAME);
  });

  describe("limits the requests of each player", () => {
    const limits = { ...LIMITS, requestsPerMinute: 2 };
    /** Forwarded is the list of addresses that the host's computers write down on the way. */
    const visit = async (app: FastifyInstance, forwarded: string) =>
      (await app.inject({ url: "/health", headers: { "x-forwarded-for": forwarded } })).statusCode;

    it("by their own address, even if they pretend to have others", async () => {
      const app = await buildApp({ database: working, gameAddress: GAME, checkGoogle: async () => null, limits, proxies: 1 });
      expect(await visit(app, "1.1.1.1")).toBe(200);
      expect(await visit(app, "9.9.9.1, 1.1.1.1")).toBe(200);
      expect(await visit(app, "9.9.9.2, 1.1.1.1")).toBe(429);
      expect(await visit(app, "2.2.2.2")).toBe(200);
    });

    it("and ignores that list if no host is in between", async () => {
      const app = await buildApp({ database: working, gameAddress: GAME, checkGoogle: async () => null, limits });
      expect(await visit(app, "1.1.1.1")).toBe(200);
      expect(await visit(app, "2.2.2.2")).toBe(200);
      expect(await visit(app, "3.3.3.3")).toBe(429);
    });
  });
});

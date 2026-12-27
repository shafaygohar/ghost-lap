import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { addAccountRoutes } from "./accounts.ts";
import { LIMITS, type Limits } from "./config.ts";
import type { Database } from "./database.ts";
import type { GoogleCheck } from "./google.ts";
import { addGhostRoute, addLapRoutes } from "./laps.ts";
import { addLeaderboardRoutes } from "./leaderboard.ts";

interface AppOptions {
  database: Database;
  /** The only website whose pages may read the answers. */
  gameAddress: string;
  checkGoogle: GoogleCheck;
  /**
   * How many computers of the host pass a request on before it arrives here. Each one adds the address it
   * got the request from. Too low, and many players share one limit. Too high, and players can fake theirs.
   */
  proxies?: number;
  limits?: Limits;
  /** What to write to the log. Tests that cause errors on purpose use "silent". */
  logLevel?: "warn" | "silent";
}

/** Builds the server without starting it, so tests can use it too. */
export async function buildApp({
  database,
  gameAddress,
  checkGoogle,
  proxies = 0,
  limits = LIMITS,
  logLevel = "warn",
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: logLevel },
    // Counting is safe because nobody can reach the server except through the host's computers.
    trustProxy: (_address: string, step: number) => step < proxies,
    bodyLimit: limits.requestBytes,
    // Without this, the text "5" would also be accepted as the number 5.
    ajv: { customOptions: { coerceTypes: false } },
  });
  await app.register(cors, { origin: gameAddress, methods: ["GET", "POST", "PATCH", "DELETE"] });
  await app.register(rateLimit, { max: limits.requestsPerMinute, timeWindow: "1 minute" });

  // Details of unexpected errors go to the log. The browser only hears that something went wrong.
  app.setErrorHandler((error: { statusCode?: number; message: string }, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      request.log.error(error);
      return reply.code(status).send({ error: "Something went wrong on the server." });
    }
    return reply.code(status).send({ error: error.message });
  });

  /** Tells if the server and its database are working. */
  app.get("/health", async (request, reply) => {
    try {
      await database.query("SELECT 1");
      return { ok: true };
    } catch (error) {
      request.log.error(error);
      return reply.code(503).send({ ok: false });
    }
  });

  addAccountRoutes(app, database, limits, checkGoogle);
  addLapRoutes(app, database, limits);
  addGhostRoute(app, database);
  addLeaderboardRoutes(app, database, limits);
  return app;
}

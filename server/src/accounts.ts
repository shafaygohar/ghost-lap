import type { FastifyInstance } from "fastify";
import type { Limits } from "./config.ts";
import type { Database } from "./database.ts";
import type { GoogleCheck } from "./google.ts";
import { Refused } from "./refused.ts";
import { createSession, endSession, requirePlayer } from "./sessions.ts";

/** What the game may know about the signed-in player. */
interface Player {
  id: string;
  nickname: string;
}

const NICKNAME = /^[A-Za-z0-9_-]{3,16}$/;

const SIGN_IN_SHAPE = {
  type: "object",
  required: ["credential"],
  additionalProperties: false,
  properties: { credential: { type: "string" }, nickname: { type: "string" } },
};

const RENAME_SHAPE = {
  type: "object",
  required: ["nickname"],
  additionalProperties: false,
  properties: { nickname: { type: "string" } },
};

export function addAccountRoutes(
  app: FastifyInstance,
  database: Database,
  limits: Limits,
  checkGoogle: GoogleCheck,
): void {
  /**
   * Signs in with Google's proof. New players are asked for a nickname first, and nothing is saved until then.
   * The game then sends the same proof again, together with the nickname.
   */
  app.post<{ Body: { credential: string; nickname?: string } }>("/sign-in", {
    schema: { body: SIGN_IN_SHAPE },
    handler: async ({ body }) => {
      const googleId = await checkGoogle(body.credential);
      if (googleId === null) {
        throw new Refused(401, "Google did not confirm this sign-in. Try again.");
      }

      const { rows } = await database.query<Player>("SELECT id, nickname FROM players WHERE google_id = $1", [googleId]);
      let player = rows[0];
      if (player === undefined) {
        if (body.nickname === undefined) {
          return { needsNickname: true };
        }
        player = await saveNickname(
          database,
          "INSERT INTO players (nickname, google_id) VALUES ($1, $2) RETURNING id, nickname",
          [body.nickname, googleId],
        );
      }
      return { key: await createSession(database, player.id, limits.sessionDays), player };
    },
  });

  app.post("/sign-out", async (request) => {
    await endSession(database, request.headers.authorization);
    return { ok: true };
  });

  // Nobody can say which player they mean. It is always the owner of the sign-in key.
  app.get("/me", async (request) => {
    const id = await requirePlayer(database, request);
    const { rows } = await database.query<Player>("SELECT id, nickname FROM players WHERE id = $1", [id]);
    return rows[0];
  });

  app.patch<{ Body: { nickname: string } }>("/me", {
    schema: { body: RENAME_SHAPE },
    handler: async (request) => {
      const id = await requirePlayer(database, request);
      return saveNickname(
        database,
        "UPDATE players SET nickname = $1 WHERE id = $2 RETURNING id, nickname",
        [request.body.nickname, id],
      );
    },
  });

  /** The database removes the player's laps and sign-in keys together with the player. */
  app.delete("/me", async (request) => {
    await database.query("DELETE FROM players WHERE id = $1", [await requirePlayer(database, request)]);
    return { ok: true };
  });
}

/** Runs a command that saves a nickname, the first value. Explains it if the nickname cannot be used. */
async function saveNickname(database: Database, sql: string, values: [nickname: string, id: string]): Promise<Player> {
  if (!NICKNAME.test(values[0])) {
    throw new Refused(400, "Use 3 to 16 letters, numbers, _ or -.");
  }
  try {
    const { rows } = await database.query<Player>(sql, values);
    return rows[0];
  } catch (error) {
    // PostgreSQL's number for "this value must be unique". Asking first would not be safe,
    // because two players could choose the same nickname at the same moment.
    if ((error as { code?: string }).code === "23505") {
      throw new Refused(409, "This nickname is taken.");
    }
    throw error;
  }
}

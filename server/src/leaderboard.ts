import type { FastifyInstance } from "fastify";
import type { Limits } from "./config.ts";
import type { Database } from "./database.ts";
import { findCarAndTrack } from "./laps.ts";
import { findPlayer } from "./sessions.ts";

interface Row {
  rank: number;
  player: string;
  nickname: string;
  time: number;
}

const QUESTION_SHAPE = {
  type: "object",
  required: ["track", "car"],
  properties: { track: { type: "string" }, car: { type: "string" } },
};

/** Answers with the fastest players for one car on one track, and the rank of the player who asks. */
export function addLeaderboardRoutes(app: FastifyInstance, database: Database, limits: Limits): void {
  app.get<{ Querystring: { track: string; car: string } }>("/leaderboard", {
    schema: { querystring: QUESTION_SHAPE },
    handler: async (request) => {
      const { track, car, versions } = findCarAndTrack(request.query);
      // Guests can look too. They just have no rank.
      const me = await findPlayer(database, request.headers.authorization);

      // The inner part numbers all current laps from fast to slow. With equal times, the earlier lap is ahead.
      const { rows } = await database.query<Row>(
        `SELECT * FROM (
           SELECT row_number() OVER (ORDER BY time_ms, driven_at, player_id)::int AS rank,
                  player_id AS player, nickname, time_ms AS time
           FROM laps JOIN players ON players.id = laps.player_id
           WHERE track = $1 AND car = $2 AND rules_version = $3 AND car_version = $4 AND layout = $5
         ) AS ranked
         WHERE rank <= $6 OR player = $7
         ORDER BY rank`,
        [track.id, car.id, ...versions, limits.leaderboardSize, me],
      );
      return {
        top: rows.filter(({ rank }) => rank <= limits.leaderboardSize),
        me: rows.find(({ player }) => player === me) ?? null,
      };
    },
  });
}

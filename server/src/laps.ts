import { CAR_MODELS } from "@ghost-lap/simulation/cars";
import { LAP_RULES_VERSION } from "@ghost-lap/simulation/config";
import { compressKeys, restoreKeys } from "@ghost-lap/simulation/recording";
import { buildTrack } from "@ghost-lap/simulation/track";
import { TRACK_LIST } from "@ghost-lap/simulation/trackList";
import type { FastifyInstance } from "fastify";
import type { Limits } from "./config.ts";
import type { Database } from "./database.ts";
import { Refused } from "./refused.ts";
import { replayTime } from "./replay.ts";
import { requirePlayer } from "./sessions.ts";

/** What the game sends. There is no lap time in it: the server works that out itself. */
interface Submission {
  track: string;
  car: string;
  rulesVersion: number;
  carVersion: number;
  layout: number;
  recording: unknown[];
}

/** Fastify refuses everything that does not look like this, and drops extra entries such as a time. */
const SUBMISSION_SHAPE = {
  type: "object",
  required: ["track", "car", "rulesVersion", "carVersion", "layout", "recording"],
  additionalProperties: false,
  properties: {
    track: { type: "string" },
    car: { type: "string" },
    rulesVersion: { type: "integer" },
    carVersion: { type: "integer" },
    layout: { type: "integer" },
    recording: { type: "array" },
  },
};

const GHOST_SHAPE = {
  type: "object",
  required: ["track", "car", "player"],
  properties: { track: { type: "string" }, car: { type: "string" }, player: { type: "string", format: "uuid" } },
};

const TRACKS = TRACK_LIST.map(buildTrack);

export function addLapRoutes(app: FastifyInstance, database: Database, limits: Limits): void {
  const countLap = app.createRateLimit({
    max: limits.lapsPerMinute,
    timeWindow: "1 minute",
    keyGenerator: (request) => `laps of ${request.playerId}`,
  });
  /** Players whose lap is being replayed right now. */
  const busy = new Set<string>();

  app.decorateRequest("playerId", "");

  app.post<{ Body: Submission }>("/laps", {
    bodyLimit: limits.lapBytes,
    schema: { body: SUBMISSION_SHAPE },
    // Runs before the upload is read, so strangers cannot make the server work.
    onRequest: async (request) => {
      request.playerId = await requirePlayer(database, request);
      const count = await countLap(request);
      if (!count.isAllowed && count.isExceeded) {
        throw new Refused(429, "Too many laps at once. Wait a minute.");
      }
    },
    handler: async (request) => {
      const { playerId, body } = request;
      if (busy.has(playerId)) {
        throw new Refused(429, "Your last lap is still being checked.");
      }
      busy.add(playerId);
      try {
        return await checkAndSave(database, playerId, body, limits);
      } finally {
        busy.delete(playerId);
      }
    },
  });
}

/** Hands out the best lap of any player, so that others can race its ghost. No sign-in needed. */
export function addGhostRoute(app: FastifyInstance, database: Database): void {
  app.get<{ Querystring: { track: string; car: string; player: string } }>("/ghost", {
    schema: { querystring: GHOST_SHAPE },
    handler: async ({ query }) => {
      const { track, car, versions } = findCarAndTrack(query);
      const { rows } = await database.query<{ nickname: string; time: number; recording: number[] }>(
        `SELECT nickname, time_ms AS time, recording
         FROM laps JOIN players ON players.id = laps.player_id
         WHERE player_id = $1 AND track = $2 AND car = $3
           AND rules_version = $4 AND car_version = $5 AND layout = $6`,
        [query.player, track.id, car.id, ...versions],
      );
      if (rows.length === 0) {
        throw new Refused(404, "This player has no time here anymore.");
      }
      return rows[0];
    },
  });
}

/** Looks up a car and a track by their names, with the versions a lap needs to count today. */
export function findCarAndTrack(names: { track: string; car: string }) {
  const track = TRACKS.find(({ id }) => id === names.track);
  const car = CAR_MODELS.find(({ id }) => id === names.car);
  if (track === undefined || car === undefined) {
    throw new Refused(400, "Unknown track or car.");
  }
  return { track, car, versions: [LAP_RULES_VERSION, car.version, track.layout] };
}

/** Drives the submitted run again, and saves the lap if it is the player's fastest. */
async function checkAndSave(database: Database, playerId: string, lap: Submission, limits: Limits) {
  const { track, car, versions } = findCarAndTrack(lap);
  // With other physics, the same keys would drive somewhere else.
  if (lap.rulesVersion !== versions[0] || lap.carVersion !== versions[1] || lap.layout !== versions[2]) {
    throw new Refused(409, "This lap was driven with another version of the game. Reload the page.");
  }

  const keys = restoreKeys(lap.recording);
  if (keys === null) {
    throw new Refused(400, "The recording is damaged.");
  }
  const time = await replayTime(keys, track, car.driving, limits);
  if (time === null) {
    throw new Refused(422, "This recording does not end with a finished lap.");
  }

  // The same keys can be compressed in different ways. Compressing them again makes copies look the same.
  const recording = compressKeys(keys);

  const copies = await database.query(
    "SELECT 1 FROM laps WHERE track = $1 AND car = $2 AND recording = $3 AND player_id <> $4",
    [track.id, car.id, recording, playerId],
  );
  if (copies.rows.length > 0) {
    throw new Refused(422, "This is a copy of another player's lap.");
  }

  // One command that adds the lap, or replaces the old one if that was slower or from an older version.
  // The database does this in one go, so two laps at the same moment cannot get mixed up.
  const { rows } = await database.query(
    `INSERT INTO laps (player_id, track, car, rules_version, car_version, layout, time_ms, recording)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (player_id, track, car) DO UPDATE SET
       rules_version = EXCLUDED.rules_version, car_version = EXCLUDED.car_version, layout = EXCLUDED.layout,
       time_ms = EXCLUDED.time_ms, recording = EXCLUDED.recording, driven_at = now()
     WHERE EXCLUDED.time_ms < laps.time_ms
        OR (laps.rules_version, laps.car_version, laps.layout)
           <> (EXCLUDED.rules_version, EXCLUDED.car_version, EXCLUDED.layout)
     RETURNING time_ms`,
    [playerId, track.id, car.id, ...versions, time, recording],
  );
  return { time, saved: rows.length > 0 };
}

declare module "fastify" {
  interface FastifyRequest {
    /** The signed-in player. Only filled on addresses that need one. */
    playerId: string;
  }
}

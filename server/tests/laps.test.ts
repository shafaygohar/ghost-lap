import { PGlite } from "@electric-sql/pglite";
import { CAR_MODELS } from "@ghost-lap/simulation/cars";
import { LAP_RULES_VERSION } from "@ghost-lap/simulation/config";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { packKeys, Recorder } from "@ghost-lap/simulation/recording";
import { buildTrack } from "@ghost-lap/simulation/track";
import { TRACK_LIST } from "@ghost-lap/simulation/trackList";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { replayRun } from "../../src/game/ghost";
import { robotInput } from "../../tests/testDriver";
import { buildApp } from "../src/buildApp.ts";
import { LIMITS } from "../src/config.ts";
import type { Database } from "../src/database.ts";
import { createSession } from "../src/sessions.ts";
import { createTables } from "../src/tables.ts";

const database: Database = new PGlite();
let app: Awaited<ReturnType<typeof buildApp>>;
let max: Player;
let ana: Player;

interface Player {
  id: string;
  key: string;
}

beforeAll(() => createTables(database));
beforeEach(async () => {
  await database.query("TRUNCATE players CASCADE");
  app = await makeApp();
  max = await addPlayer("Max");
  ana = await addPlayer("Ana");
});

function makeApp(limits = LIMITS) {
  return buildApp({ database, gameAddress: "http://localhost:5173", checkGoogle: async () => null, limits, logLevel: "silent" });
}

async function addPlayer(nickname: string, sessionDays = 1): Promise<Player> {
  const { rows } = await database.query<{ id: string }>(
    "INSERT INTO players (google_id, nickname) VALUES ($1, $1) RETURNING id",
    [nickname],
  );
  return { id: rows[0].id, key: await createSession(database, rows[0].id, sessionDays) };
}

/** The keys of a robot drive up to its first finished lap, and the time of that lap. */
function robotRun(trackIndex = 0, carIndex = 0, brakeSteps = 0): { keys: number[]; time: number } {
  const track = buildTrack(TRACK_LIST[trackIndex]);
  const { driving } = CAR_MODELS[carIndex];
  const keys: number[] = [];
  let race = startRace(track, driving);
  while (keys.length < 60 * 60) {
    const braking = keys.length >= 200 && keys.length < 200 + brakeSteps;
    const input = { ...robotInput(race, track, driving), ...(braking ? { accelerate: false, brake: true } : {}) };
    const result = stepRace(race, input, track, driving);
    race = result.race;
    keys.push(packKeys(input));
    if (result.event?.type === "finished") {
      return { keys, time: result.event.time };
    }
  }
  throw new Error("The robot did not finish.");
}

/** Changes one key of a run, so that it still finishes, but with another time. */
function editOneKey(run: { keys: number[]; time: number }): { keys: number[]; time: number } {
  const track = buildTrack(TRACK_LIST[0]);
  // Edits in the last 5 seconds do not change the time, so the search starts before them.
  for (let step = run.keys.length - 300; step > 0; step--) {
    const keys = run.keys.map((key, i) => (i === step ? key ^ 1 : key));
    const time = replayRun(keys, track, CAR_MODELS[0].driving)?.time;
    if (time !== undefined && time !== run.time) {
      return { keys, time };
    }
  }
  throw new Error("No such edit found.");
}

function compress(keys: number[]): readonly number[] {
  const recorder = new Recorder();
  keys.forEach((key) => recorder.addStep(key));
  return recorder.recording!;
}

const RUN = robotRun();
const LAP = {
  track: "first-track",
  car: "ember",
  rulesVersion: LAP_RULES_VERSION,
  carVersion: CAR_MODELS[0].version,
  layout: TRACK_LIST[0].layout ?? 1,
  recording: compress(RUN.keys),
};

const SLOW_RUN = robotRun(0, 0, 20);
const SLOWER = { ...LAP, recording: compress(SLOW_RUN.keys) };

function send(player: Player | null, lap: unknown, server = app) {
  const headers: Record<string, string> = player === null ? {} : { authorization: `Bearer ${player.key}` };
  return server.inject({ method: "POST", url: "/laps", headers, payload: lap as object });
}

async function savedLaps() {
  const { rows } = await database.query<{ player_id: string; car: string; time_ms: number }>(
    "SELECT player_id, car, time_ms FROM laps ORDER BY time_ms",
  );
  return rows;
}

describe("a real lap", () => {
  it("is accepted, with the time the server worked out", async () => {
    const answer = await send(max, LAP);
    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ time: RUN.time, saved: true });
    expect(await savedLaps()).toEqual([{ player_id: max.id, car: "ember", time_ms: RUN.time }]);
  });

  it("is accepted on another track with another car", async () => {
    const run = robotRun(2, 1);
    const [track, car] = [TRACK_LIST[2], CAR_MODELS[1]];
    const versions = { carVersion: car.version, layout: track.layout };
    const answer = await send(max, { ...LAP, ...versions, track: track.id, car: car.id, recording: compress(run.keys) });
    expect(answer.json()).toEqual({ time: run.time, saved: true });
  });

  it("only replaces a slower one", async () => {
    expect(SLOW_RUN.time).toBeGreaterThan(RUN.time);
    expect((await send(max, SLOWER)).json()).toEqual({ time: SLOW_RUN.time, saved: true });
    expect((await send(max, LAP)).json().saved).toBe(true);
    expect((await send(max, SLOWER)).json().saved).toBe(false);
    expect(await savedLaps()).toMatchObject([{ time_ms: RUN.time }]);
  });

  it("replaces a faster one from an older version", async () => {
    await send(max, LAP);
    await database.query("UPDATE laps SET car_version = car_version - 1, time_ms = 1000");
    expect((await send(max, LAP)).json()).toEqual({ time: RUN.time, saved: true });
  });
});

describe("cheating", () => {
  it("with a changed time does nothing, because the time is ignored", async () => {
    const answer = await send(max, { ...LAP, time: 1, time_ms: 1, splits: [1, 2, 3] });
    expect(answer.json().time).toBe(RUN.time);
    expect(await savedLaps()).toMatchObject([{ time_ms: RUN.time }]);
  });

  it("with an edited key gives the time those keys really drive", async () => {
    const edited = editOneKey(RUN);
    const answer = await send(max, { ...LAP, recording: compress(edited.keys) });
    expect(answer.json().time).toBe(edited.time);
    expect(await savedLaps()).toMatchObject([{ time_ms: edited.time }]);
  });

  it.each([
    ["steering away", RUN.keys.map((key, step) => (step > 300 ? 5 : key))],
    ["a missing start", RUN.keys.slice(200)],
    ["a missing end", RUN.keys.slice(0, -1)],
    ["driving on after the lap", [...RUN.keys, 1]],
  ])("with keys that do not end in a finished lap is refused: %s", async (_, keys) => {
    expect((await send(max, { ...LAP, recording: compress(keys) })).statusCode).toBe(422);
    expect(await savedLaps()).toEqual([]);
  });

  it("with another player's lap is refused, even if it is compressed in another way", async () => {
    await send(max, LAP);
    const [keys, count, ...rest] = LAP.recording;
    for (const recording of [LAP.recording, [keys, 1, keys, count - 1, ...rest]]) {
      expect((await send(ana, { ...LAP, recording })).statusCode).toBe(422);
    }
    expect(await savedLaps()).toMatchObject([{ player_id: max.id }]);
  });
});

describe("a submission is refused", () => {
  it.each([
    ["old physics", { rulesVersion: LAP.rulesVersion - 1 }, 409],
    ["an old car", { carVersion: LAP.carVersion - 1 }, 409],
    ["an old track", { layout: LAP.layout - 1 }, 409],
    ["an unknown car", { car: "rocket" }, 400],
    ["an unknown track", { track: "moon" }, 400],
    ["a version that is text", { carVersion: "3" }, 400],
    ["a missing recording", { recording: undefined }, 400],
    ["an empty recording", { recording: [] }, 400],
    ["a damaged recording", { recording: [1, -5] }, 400],
    ["a recording with other things in it", { recording: [{ keys: 1 }, "2"] }, 400],
    ["a recording that is far too long", { recording: [1, 1e12] }, 400],
    ["a huge upload", { recording: Array(80_000).fill(1) }, 413],
  ])("with %s", async (_, change, status) => {
    const answer = await send(max, { ...LAP, ...change });
    expect(answer.statusCode).toBe(status);
    expect(answer.json().error).toEqual(expect.any(String));
    expect(await savedLaps()).toEqual([]);
  });

  it("if its replay takes too long", async () => {
    const strict = await makeApp({ ...LIMITS, replayTime: 0 });
    expect((await send(max, LAP, strict)).statusCode).toBe(503);
    expect(await savedLaps()).toEqual([]);
  });

  it("after too many in one minute, but other players can go on", async () => {
    for (let i = 0; i < LIMITS.lapsPerMinute; i++) {
      expect((await send(max, LAP)).statusCode).toBe(200);
    }
    expect((await send(max, LAP)).statusCode).toBe(429);
    expect((await send(ana, SLOWER)).statusCode).toBe(200);
  });

  it("while the last one is still being checked", async () => {
    const answers = await Promise.all([send(max, LAP), send(max, LAP)]);
    expect(answers.map((answer) => answer.statusCode).sort()).toEqual([200, 429]);
  });
});

describe("signing in", () => {
  it("is needed to send a lap", async () => {
    expect((await send(null, LAP)).statusCode).toBe(401);
    expect((await send({ id: max.id, key: "guess" }, LAP)).statusCode).toBe(401);
    // Knowing the public id of a player, or the fingerprint in the database, does not help.
    expect((await send({ id: max.id, key: max.id }, LAP)).statusCode).toBe(401);
    const { rows } = await database.query<{ key_hash: string }>("SELECT key_hash FROM sessions");
    expect((await send({ id: max.id, key: rows[0].key_hash }, LAP)).statusCode).toBe(401);
    expect(await savedLaps()).toEqual([]);
  });

  it("ends after some time", async () => {
    const old = await addPlayer("Old", -1);
    expect((await send(old, LAP)).statusCode).toBe(401);
  });

  it("only lets players change their own laps", async () => {
    await send(max, LAP);
    // Ana says she is Max, but the server only looks at her key.
    await send(ana, { ...SLOWER, player_id: max.id, playerId: max.id });
    expect(await savedLaps()).toMatchObject([
      { player_id: max.id, time_ms: RUN.time },
      { player_id: ana.id, time_ms: SLOW_RUN.time },
    ]);
  });
});

it("blocks an address that sends too many requests", async () => {
  const strict = await makeApp({ ...LIMITS, requestsPerMinute: 3 });
  const answers = [];
  for (let i = 0; i < 4; i++) {
    answers.push((await strict.inject("/health")).statusCode);
  }
  expect(answers).toEqual([200, 200, 200, 429]);
});

describe("the ghost of a player", () => {
  const ask = (player: string, place = "track=first-track&car=ember") => app.inject(`/ghost?${place}&player=${player}`);

  it("can be loaded by everyone, and drives exactly the saved time", async () => {
    await send(max, LAP);
    const answer = await ask(max.id);
    expect(answer.json()).toEqual({ nickname: "Max", time: RUN.time, recording: LAP.recording });
  });

  it("is always the newest best lap", async () => {
    await send(max, SLOWER);
    await send(max, LAP);
    expect((await ask(max.id)).json().time).toBe(RUN.time);
  });

  it("is missing if the player has no lap here, is deleted, or drove an old version", async () => {
    expect((await ask(ana.id)).statusCode).toBe(404);
    await send(max, LAP);
    expect((await ask(max.id, "track=first-track&car=gecko")).statusCode).toBe(404);
    await database.query("UPDATE laps SET car_version = 1");
    expect((await ask(max.id)).statusCode).toBe(404);
    await database.query("DELETE FROM players WHERE id = $1", [max.id]);
    expect((await ask(max.id)).statusCode).toBe(404);
  });

  it("needs a real player id, track and car", async () => {
    expect((await ask("max")).statusCode).toBe(400);
    expect((await ask(max.id, "track=moon&car=ember")).statusCode).toBe(400);
  });
});

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/buildApp.ts";
import type { Database } from "../src/database.ts";
import { createSession } from "../src/sessions.ts";
import { createTables } from "../src/tables.ts";

const database: Database = new PGlite();
let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
  await createTables(database);
});
beforeEach(async () => {
  await database.query("TRUNCATE players CASCADE");
  app = await buildApp({ database, gameAddress: "http://localhost:5173", checkGoogle: async () => null, logLevel: "silent" });
});

/** Adds a player with one lap. Later calls are later laps. */
async function addLap(nickname: string, time: number, change: { car?: string; version?: number; hour?: number } = {}) {
  const { rows } = await database.query<{ id: string }>(
    `INSERT INTO players (google_id, nickname) VALUES ($1, $1)
     ON CONFLICT (google_id) DO UPDATE SET nickname = EXCLUDED.nickname RETURNING id`,
    [nickname],
  );
  await database.query(
    `INSERT INTO laps VALUES ($1, 'first-track', $2, 2, $3, 1, $4, '{1,10}', make_timestamptz(2026, 1, 1, $5, 0, 0))`,
    [rows[0].id, change.car ?? "ember", change.version ?? 3, time, change.hour ?? 0],
  );
  return rows[0].id;
}

async function ask(player?: string, question = "track=first-track&car=ember") {
  const headers: Record<string, string> = {};
  if (player !== undefined) {
    headers.authorization = `Bearer ${await createSession(database, player, 1)}`;
  }
  return app.inject({ url: `/leaderboard?${question}`, headers });
}

describe("the leaderboard", () => {
  it("is empty without laps", async () => {
    expect((await ask()).json()).toEqual({ top: [], me: null });
  });

  it("sorts by time, and puts the earlier lap ahead if times are equal", async () => {
    await addLap("Slow", 50_000);
    await addLap("Second", 40_000, { hour: 5 });
    await addLap("First", 40_000, { hour: 4 });
    const { top } = (await ask()).json();
    expect(top.map((row: { rank: number; nickname: string }) => [row.rank, row.nickname])).toEqual([
      [1, "First"],
      [2, "Second"],
      [3, "Slow"],
    ]);
  });

  it("shows 20 players, and the rank of a player further down", async () => {
    let last = "";
    for (let i = 1; i <= 25; i++) {
      last = await addLap(`Player_${i}`, 40_000 + i);
    }
    const { top, me } = (await ask(last)).json();
    expect(top).toHaveLength(20);
    expect(me).toEqual({ rank: 25, player: last, nickname: "Player_25", time: 40_025 });
  });

  it("also tells players in the top 20 their rank", async () => {
    await addLap("Fast", 39_000);
    const me = await addLap("Myself", 40_000);
    expect((await ask(me)).json().me).toMatchObject({ rank: 2, nickname: "Myself" });
  });

  it("gives guests and players without a lap no rank", async () => {
    await addLap("Fast", 39_000);
    const other = await addLap("Other", 39_000, { car: "gecko", version: 1 });
    expect((await ask()).json().me).toBeNull();
    expect((await ask(other)).json().me).toBeNull();
  });

  it("only shows laps with this car and the current versions", async () => {
    await addLap("Old", 1000, { version: 2 });
    await addLap("Other_car", 1000, { car: "gecko", version: 1 });
    await addLap("Now", 40_000);
    expect((await ask()).json().top).toMatchObject([{ rank: 1, nickname: "Now" }]);
  });

  it("never shows anything private", async () => {
    await addLap("Max", 40_000);
    const [row] = (await ask()).json().top;
    expect(Object.keys(row).sort()).toEqual(["nickname", "player", "rank", "time"]);
  });

  it.each(["", "track=first-track", "track=moon&car=ember", "track=first-track&car=rocket"])(
    "refuses the question %j",
    async (question) => {
      expect((await ask(undefined, question)).statusCode).toBe(400);
    },
  );
});

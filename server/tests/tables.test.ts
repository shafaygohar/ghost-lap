import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../src/database.ts";
import { createTables } from "../src/tables.ts";

// PGlite is a real PostgreSQL that runs inside the test. All tests share one, and each starts with empty tables.
const database: Database = new PGlite();
beforeAll(() => createTables(database));
beforeEach(() => database.query("TRUNCATE players CASCADE"));

async function addPlayer(googleId: string, nickname: string): Promise<string> {
  const { rows } = await database.query<{ id: string }>(
    "INSERT INTO players (google_id, nickname) VALUES ($1, $2) RETURNING id",
    [googleId, nickname],
  );
  return rows[0].id;
}

function addLap(playerId: string, car: string, time: number) {
  return database.query(
    `INSERT INTO laps (player_id, track, car, rules_version, car_version, layout, time_ms, recording)
     VALUES ($1, 'first-track', $2, 2, 3, 1, $3, $4)`,
    [playerId, car, time, [1, 120, 5, 30]],
  );
}

async function count(table: "players" | "sessions" | "laps"): Promise<number> {
  const { rows } = await database.query<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
  return rows[0].count;
}

describe("the tables", () => {
  it("can be created again without losing data", async () => {
    await addPlayer("1", "Max");
    await createTables(database);
    expect(await count("players")).toBe(1);
  });

  it("keep a recording exactly as it was", async () => {
    await addLap(await addPlayer("1", "Max"), "ember", 42317);
    const { rows } = await database.query("SELECT time_ms, recording FROM laps");
    expect(rows).toEqual([{ time_ms: 42317, recording: [1, 120, 5, 30] }]);
  });

  it("allow only one player per Google account and per nickname", async () => {
    await addPlayer("1", "Max");
    await expect(addPlayer("1", "Other")).rejects.toThrow(/unique/);
    await expect(addPlayer("2", "mAX")).rejects.toThrow(/unique/);
  });

  it.each(["ab", "a".repeat(17), "two words", "<b>hi</b>", ""])("refuse the nickname %j", async (nickname) => {
    await expect(addPlayer("1", nickname)).rejects.toThrow(/check/);
  });

  it("allow only one lap per player, track and car", async () => {
    const player = await addPlayer("1", "Max");
    await addLap(player, "ember", 42317);
    await addLap(player, "gecko", 40000);
    await expect(addLap(player, "ember", 41000)).rejects.toThrow(/unique/);
  });

  it("remove everything of a deleted player, and nothing of the others", async () => {
    const max = await addPlayer("1", "Max");
    const ana = await addPlayer("2", "Ana");
    for (const player of [max, ana]) {
      await addLap(player, "ember", 42317);
      await database.query("INSERT INTO sessions VALUES ($1, $2, now())", [`key of ${player}`, player]);
    }
    await database.query("DELETE FROM players WHERE id = $1", [max]);

    expect(await count("sessions")).toBe(1);
    const { rows } = await database.query("SELECT player_id FROM laps");
    expect(rows).toEqual([{ player_id: ana }]);
  });
});

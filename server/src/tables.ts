import type { Database } from "./database.ts";

// "IF NOT EXISTS" makes it safe to run these at every start.
// ON DELETE CASCADE: when a player is deleted, their sessions and laps go too.
const TABLES = [
  // Google's account number is the only thing we know about the real person.
  `CREATE TABLE IF NOT EXISTS players (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id  text NOT NULL UNIQUE,
    nickname   text NOT NULL CHECK (nickname ~ '^[A-Za-z0-9_-]{3,16}$'),
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  // "Max" and "max" count as the same nickname.
  `CREATE UNIQUE INDEX IF NOT EXISTS players_nickname ON players (lower(nickname))`,

  // Only a fingerprint of the sign-in key is stored, so a stolen database cannot be used to sign in.
  `CREATE TABLE IF NOT EXISTS sessions (
    key_hash   text PRIMARY KEY,
    player_id  uuid NOT NULL REFERENCES players ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  )`,

  // The three columns of the primary key together allow one best lap per player, track and car.
  `CREATE TABLE IF NOT EXISTS laps (
    player_id     uuid NOT NULL REFERENCES players ON DELETE CASCADE,
    track         text NOT NULL,
    car           text NOT NULL,
    rules_version integer NOT NULL,
    car_version   integer NOT NULL,
    layout        integer NOT NULL,
    time_ms       integer NOT NULL CHECK (time_ms > 0),
    recording     integer[] NOT NULL,
    driven_at     timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (player_id, track, car)
  )`,

  // Keeps the laps sorted for the leaderboard, so the fastest are found without reading the whole table.
  `CREATE INDEX IF NOT EXISTS laps_leaderboard ON laps (track, car, time_ms, driven_at)`,
];

/** Creates all tables that are not there yet. Existing data stays. */
export async function createTables(database: Database): Promise<void> {
  for (const sql of TABLES) {
    await database.query(sql);
  }
}

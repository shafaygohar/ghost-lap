import { createHash, randomBytes } from "node:crypto";
import type { Database } from "./database.ts";
import { Refused } from "./refused.ts";

/**
 * Signs a player in. The returned key is random and proves who they are, like a cloakroom ticket.
 * Only its fingerprint is stored, so this is the only moment the server knows the key itself.
 */
export async function createSession(database: Database, playerId: string, days: number): Promise<string> {
  // A good moment to throw away keys that are too old.
  await database.query("DELETE FROM sessions WHERE expires_at <= now()");
  const key = randomBytes(32).toString("base64url");
  await database.query(
    "INSERT INTO sessions (key_hash, player_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))",
    [fingerprint(key), playerId, days],
  );
  return key;
}

/** Finds the player for the header "Authorization: Bearer <key>". Returns null if the key is wrong or too old. */
export async function findPlayer(database: Database, header: string | undefined): Promise<string | null> {
  if (header === undefined || !header.startsWith("Bearer ")) {
    return null;
  }
  const { rows } = await database.query<{ player_id: string }>(
    "SELECT player_id FROM sessions WHERE key_hash = $1 AND expires_at > now()",
    [fingerprint(header.slice("Bearer ".length))],
  );
  return rows[0]?.player_id ?? null;
}

/** Like findPlayer, but refuses the request if nobody is signed in. */
export async function requirePlayer(
  database: Database,
  request: { headers: { authorization?: string } },
): Promise<string> {
  const player = await findPlayer(database, request.headers.authorization);
  if (player === null) {
    throw new Refused(401, "Sign in first.");
  }
  return player;
}

/** Signs a player out on this device. The key is worthless afterwards. */
export async function endSession(database: Database, header = ""): Promise<void> {
  await database.query("DELETE FROM sessions WHERE key_hash = $1", [fingerprint(header.replace("Bearer ", ""))]);
}

/** SHA-256 only works in one direction: nobody can get the key back from its fingerprint. */
function fingerprint(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

import { ONLINE } from "../config";

const ADDRESS = import.meta.env.VITE_API_URL;

/** False if this build does not know a server. Then the game hides everything online. */
export const hasServer = ADDRESS !== undefined && ADDRESS !== "";

/** The server understood the request, but said no. The message can be shown to the player. */
export class ServerSaysNo extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** One line of a leaderboard. */
export interface RankedLap {
  rank: number;
  /** The public id of the player. */
  player: string;
  nickname: string;
  /** In milliseconds. */
  time: number;
}

export interface LeaderboardData {
  top: RankedLap[];
  /** The player's own line, or null for guests and players without a lap. */
  me: RankedLap | null;
}

export interface Player {
  id: string;
  nickname: string;
}

/** The answer to a sign-in. New players have to choose a nickname first. */
export type SignInAnswer = { needsNickname: true } | { key: string; player: Player };

/** A finished run. It has no time in it, because the server works that out itself. */
export interface LapUpload {
  track: string;
  car: string;
  rulesVersion: number;
  carVersion: number;
  layout: number;
  recording: readonly number[];
}

/** Key is the player's sign-in key, or null for guests. */
export function loadLeaderboard(
  track: string,
  car: string,
  key: string | null,
  stop: AbortSignal,
): Promise<LeaderboardData> {
  return ask("GET", `/leaderboard?${new URLSearchParams({ track, car })}`, { key, stop });
}

/** Gets the best lap of any player. */
export function loadGhost(
  track: string,
  car: string,
  player: string,
  stop: AbortSignal,
): Promise<{ nickname: string; time: number; recording: unknown }> {
  return ask("GET", `/ghost?${new URLSearchParams({ track, car, player })}`, { stop });
}

/** Credential is Google's proof of the sign-in. */
export function signIn(credential: string, nickname?: string): Promise<SignInAnswer> {
  return ask("POST", "/sign-in", { body: { credential, nickname } });
}

export function signOut(key: string): Promise<unknown> {
  return ask("POST", "/sign-out", { key });
}

export function loadPlayer(key: string): Promise<Player> {
  return ask("GET", "/me", { key });
}

export function rename(key: string, nickname: string): Promise<Player> {
  return ask("PATCH", "/me", { key, body: { nickname } });
}

export function deletePlayer(key: string): Promise<unknown> {
  return ask("DELETE", "/me", { key });
}

/** Saved is false if the server already has a faster lap of this player. */
export function sendLap(key: string, lap: LapUpload): Promise<{ time: number; saved: boolean }> {
  return ask("POST", "/laps", { key, body: lap });
}

/** Sends one request. Fails with ServerSaysNo if the server refuses, or another error if it cannot be reached. */
async function ask<Answer>(
  method: string,
  path: string,
  { key = null, body, stop }: { key?: string | null; body?: object; stop?: AbortSignal },
): Promise<Answer> {
  const headers: Record<string, string> = {};
  if (key !== null) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  // Whichever comes first: the game no longer needs the answer, or the server took too long.
  const tooLong = AbortSignal.timeout(ONLINE.longestWait);
  const signal = stop === undefined ? tooLong : AbortSignal.any([stop, tooLong]);
  const response = await fetch(`${ADDRESS}${path}`, { method, headers, body: JSON.stringify(body), signal });
  const answer = await response.json();
  if (!response.ok) {
    throw new ServerSaysNo(response.status, answer.error);
  }
  return answer;
}

/** Every limit of the server, with what it changes. Tests can use other numbers. */
export const LIMITS = {
  /** Requests per minute from one internet address. Higher helps many players behind one address. */
  requestsPerMinute: 120,
  /** Laps one player may send per minute. Nobody can finish more real laps than this. */
  lapsPerMinute: 10,
  /** Largest upload for everything except laps, in bytes. Google's proof is about 1 KB. */
  requestBytes: 16 * 1024,
  /** Largest upload for one lap, in bytes. A usual run is about 2 KB, and 30 minutes of busy driving about 85 KB. */
  lapBytes: 128 * 1024,
  /** Longest time one replay may take, in milliseconds. */
  replayTime: 5000,
  /** Steps driven before the server looks after other requests. Lower answers others sooner. */
  replayStepsAtOnce: 2000,
  /** How many players a leaderboard shows. */
  leaderboardSize: 20,
  /** Days until a player has to sign in again. */
  sessionDays: 90,
};

export type Limits = typeof LIMITS;

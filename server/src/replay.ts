import { setImmediate } from "node:timers/promises";
import type { Driving } from "@ghost-lap/simulation/config";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { unpackKeys } from "@ghost-lap/simulation/recording";
import type { Track } from "@ghost-lap/simulation/track";
import type { Limits } from "./config.ts";
import { Refused } from "./refused.ts";

/**
 * Drives a whole run again from the start position, with the same simulation as the game.
 * Returns the time of the lap that the last step finished, in milliseconds, or null if it finished none.
 */
export async function replayTime(
  keys: readonly number[],
  track: Track,
  driving: Driving,
  limits: Limits,
): Promise<number | null> {
  const start = performance.now();
  let race = startRace(track, driving);
  let time: number | null = null;

  for (let step = 0; step < keys.length; step++) {
    const result = stepRace(race, unpackKeys(keys[step]), track, driving);
    race = result.race;
    time = result.event?.type === "finished" ? result.event.time : null;

    // Node does one thing at a time. This pause lets it answer other requests during a long replay.
    if ((step + 1) % limits.replayStepsAtOnce === 0) {
      await setImmediate();
      if (performance.now() - start > limits.replayTime) {
        throw new Refused(503, "The server is too busy to check this lap. Try again later.");
      }
    }
  }
  return time;
}

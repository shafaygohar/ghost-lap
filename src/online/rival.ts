import { restoreKeys } from "@ghost-lap/simulation/recording";
import { buildTrack } from "@ghost-lap/simulation/track";
import type { Car } from "../cars";
import type { Course } from "../courses";
import { replayRun, type GhostLap } from "../game/ghost";
import { loadGhost } from "./server";

/** Another player whose ghost can be raced. */
export interface Rival {
  player: string;
  nickname: string;
  lap: GhostLap;
}

/** Gets the best lap of a player. Fails if there is none, or if the server cannot be reached. */
export async function loadRival(course: Course, car: Car, player: string, stop: AbortSignal): Promise<Rival> {
  const { nickname, time, recording } = await loadGhost(course.data.id, car.id, player, stop);
  // Like with our own ghosts, driving the run again must give the promised time.
  const keys = restoreKeys(recording);
  const lap = keys === null ? null : replayRun(keys, buildTrack(course.data), car.driving);
  if (lap === null || lap.time !== time) {
    throw new Error("The ghost does not fit its time.");
  }
  return { player, nickname, lap };
}

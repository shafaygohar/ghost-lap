import { LAP_RULES_VERSION } from "@ghost-lap/simulation/config";
import { restoreKeys } from "@ghost-lap/simulation/recording";
import type { BestLap } from "./lapBoard";

/** The parts of a track that matter for saving. */
interface SavedTrack {
  id: string;
  /** Missing means 1. */
  layout?: number;
  checkpoints: readonly unknown[];
}

/** The parts of a car that matter for saving. */
interface SavedCar {
  id: string;
  version: number;
}

/**
 * What we know about a saved ghost.
 * none: no lap yet, or a lap from before ghosts existed.
 * outdated: the car or the track changed since, so the same keys would drive somewhere else.
 */
export type GhostStatus = "ready" | "none" | "outdated" | "damaged";

export interface SavedLap {
  best: BestLap | null;
  ghost: GhostStatus;
  /** The keys of the whole run, one number per step. Only there if the ghost is ready. */
  keys: readonly number[] | null;
}

const NOTHING: SavedLap = { best: null, ghost: "none", keys: null };

/** Loads the best lap and its ghost. Whatever cannot be used is left out. */
export function loadLap(track: SavedTrack, car: SavedCar): SavedLap {
  try {
    const text = localStorage.getItem(keyFor(track, car.id));
    if (text === null) {
      return NOTHING;
    }
    // The player or another program may have changed the text, so check everything.
    const data = JSON.parse(text);
    const usable =
      isTime(data.time) &&
      Array.isArray(data.splits) &&
      data.splits.length === track.checkpoints.length &&
      data.splits.every(isTime);
    if (!usable) {
      return NOTHING;
    }

    // The physics version is made of two numbers: one for all cars, and one for this car.
    // Older laps were saved without the car and layout numbers, so they count as 1.
    const samePhysics = data.version === LAP_RULES_VERSION && (data.car ?? 1) === car.version;
    const sameTrack = (data.layout ?? 1) === (track.layout ?? 1);
    if (!samePhysics || !sameTrack) {
      return { best: null, ghost: "outdated", keys: null };
    }

    const best = { time: data.time, splits: data.splits };
    if (data.recording === undefined) {
      return { best, ghost: "none", keys: null };
    }
    const keys = restoreKeys(data.recording);
    return { best, ghost: keys === null ? "damaged" : "ready", keys };
  } catch {
    return NOTHING; // Storage is blocked or the text is broken. Play without a best lap.
  }
}

/** Loads only the best lap, or null if there is none or it cannot be used. */
export function loadBestLap(track: SavedTrack, car: SavedCar): BestLap | null {
  return loadLap(track, car).best;
}

/**
 * Saves the best lap together with its recording, in one piece, so they always belong together.
 * Returns false if storage is blocked or full. The game just goes on, and the old lap stays saved.
 */
export function saveBestLap(
  track: SavedTrack,
  car: SavedCar,
  best: BestLap,
  recording: readonly number[] | null = null,
): boolean {
  try {
    const versions = { version: LAP_RULES_VERSION, layout: track.layout ?? 1, car: car.version };
    // JSON leaves out undefined, so a lap without a recording has no such entry.
    const text = JSON.stringify({ ...versions, ...best, recording: recording ?? undefined });
    localStorage.setItem(keyFor(track, car.id), text);
    return true;
  } catch {
    return false;
  }
}

/** Every car has its own best lap. The first car keeps the short name from when it was the only one. */
function keyFor(track: SavedTrack, carId: string): string {
  const key = `ghost-lap:best:${track.id}`;
  return carId === "ember" ? key : `${key}:${carId}`;
}

function isTime(value: unknown): boolean {
  return Number.isInteger(value) && Number(value) > 0;
}

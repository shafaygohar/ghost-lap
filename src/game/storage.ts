import { LAP_RULES_VERSION } from "../config";
import type { BestLap } from "./lapBoard";

/** The parts of a track that matter for saving. */
interface SavedTrack {
  id: string;
  /** Missing means 1. */
  layout?: number;
  checkpoints: readonly unknown[];
}

/** Loads the best lap, or null if there is none or it cannot be used. */
export function loadBestLap(track: SavedTrack, carId: string): BestLap | null {
  try {
    const text = localStorage.getItem(keyFor(track, carId));
    if (text === null) {
      return null;
    }
    // The player or another program may have changed the text, so check everything.
    const data = JSON.parse(text);
    const usable =
      data.version === LAP_RULES_VERSION &&
      // Laps saved before layouts existed have no number, so they count as layout 1.
      (data.layout ?? 1) === (track.layout ?? 1) &&
      isTime(data.time) &&
      Array.isArray(data.splits) &&
      data.splits.length === track.checkpoints.length &&
      data.splits.every(isTime);
    return usable ? { time: data.time, splits: data.splits } : null;
  } catch {
    return null; // Storage is blocked or the text is broken. Play without a best lap.
  }
}

/** Saves the best lap. If storage is blocked or full, the game just goes on. */
export function saveBestLap(track: SavedTrack, carId: string, best: BestLap): void {
  try {
    const text = JSON.stringify({ version: LAP_RULES_VERSION, layout: track.layout ?? 1, ...best });
    localStorage.setItem(keyFor(track, carId), text);
  } catch {
    // Nothing to do: the best lap still counts until the page is closed.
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

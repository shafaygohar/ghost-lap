import { LAP_RULES_VERSION } from "../config";
import type { BestLap } from "./lapBoard";

/** Loads the best lap, or null if there is none or it cannot be used. */
export function loadBestLap(trackId: string, checkpointCount: number): BestLap | null {
  try {
    const text = localStorage.getItem(keyFor(trackId));
    if (text === null) {
      return null;
    }
    // The player or another program may have changed the text, so check everything.
    const data = JSON.parse(text);
    const usable =
      data.version === LAP_RULES_VERSION &&
      isTime(data.time) &&
      Array.isArray(data.splits) &&
      data.splits.length === checkpointCount &&
      data.splits.every(isTime);
    return usable ? { time: data.time, splits: data.splits } : null;
  } catch {
    return null; // Storage is blocked or the text is broken. Play without a best lap.
  }
}

/** Saves the best lap. If storage is blocked or full, the game just goes on. */
export function saveBestLap(trackId: string, best: BestLap): void {
  try {
    localStorage.setItem(keyFor(trackId), JSON.stringify({ version: LAP_RULES_VERSION, ...best }));
  } catch {
    // Nothing to do: the best lap still counts until the page is closed.
  }
}

function keyFor(trackId: string): string {
  return `ghost-lap:best:${trackId}`;
}

function isTime(value: unknown): boolean {
  return Number.isInteger(value) && Number(value) > 0;
}

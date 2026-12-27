import { MAX_RUN_STEPS } from "./config.ts";
import type { CarInput } from "./types.ts";

// A recording is the keys that were held in every step, not positions or video.
// The simulation is repeatable, so the same keys always give the same drive.

/**
 * Packs the five keys into one number from 0 to 31. Each key has its own bit,
 * so | joins them, just like in C++.
 */
export function packKeys(input: CarInput): number {
  return (
    (input.accelerate ? 1 : 0) |
    (input.brake ? 2 : 0) |
    (input.left ? 4 : 0) |
    (input.right ? 8 : 0) |
    (input.handbrake ? 16 : 0)
  );
}

/** Turns the number back into keys. & checks if a bit is set. */
export function unpackKeys(keys: number): CarInput {
  return {
    accelerate: (keys & 1) !== 0,
    brake: (keys & 2) !== 0,
    left: (keys & 4) !== 0,
    right: (keys & 8) !== 0,
    handbrake: (keys & 16) !== 0,
  };
}

/**
 * Records a whole run and compresses it at the same time, with run-length encoding:
 * instead of 1 1 1 1 1 5 5 5 it keeps [1, 5, 5, 3], which means five times 1, then three times 5.
 */
export class Recorder {
  private runs: number[] = [];
  private steps = 0;

  addStep(keys: number): void {
    this.steps++;
    if (this.steps > MAX_RUN_STEPS) {
      return;
    }
    const last = this.runs.length - 2;
    if (last >= 0 && this.runs[last] === keys) {
      this.runs[last + 1]++;
    } else {
      this.runs.push(keys, 1);
    }
  }

  clear(): void {
    this.runs = [];
    this.steps = 0;
  }

  /** The compressed run so far, or null if it became too long. */
  get recording(): readonly number[] | null {
    return this.steps > MAX_RUN_STEPS ? null : this.runs;
  }
}

/** Undoes the compression: one number per step. Returns null if the data is damaged. */
export function restoreKeys(recording: unknown): number[] | null {
  if (!Array.isArray(recording) || recording.length === 0 || recording.length % 2 !== 0) {
    return null;
  }

  const keys: number[] = [];
  for (let i = 0; i < recording.length; i += 2) {
    const value = recording[i];
    const count = recording[i + 1];
    const valid = Number.isInteger(value) && value >= 0 && value < 32 && Number.isInteger(count) && count > 0;
    // The length is checked before adding, so a huge false count cannot fill the memory.
    if (!valid || keys.length + count > MAX_RUN_STEPS) {
      return null;
    }
    for (let n = 0; n < count; n++) {
      keys.push(value);
    }
  }
  return keys;
}

/** Compresses the keys of a whole run at once. Gives null if the run is too long. */
export function compressKeys(keys: readonly number[]): readonly number[] | null {
  const recorder = new Recorder();
  keys.forEach((key) => recorder.addStep(key));
  return recorder.recording;
}

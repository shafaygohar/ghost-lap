import { STEPS_PER_SECOND } from "./config.ts";
import type { Gate, Track } from "./track.ts";
import type { Point } from "./types.ts";

/** Everything we know about the lap being driven. */
export interface LapState {
  /** False until the car first crosses the start line. */
  readonly running: boolean;
  /** Whole steps since the step in which the lap started. */
  readonly steps: number;
  /** Where inside that first step the line was crossed, from 0 to 1. */
  readonly startPart: number;
  /** Time at each checkpoint passed so far, in milliseconds. */
  readonly splits: readonly number[];
}

/** Something that happened in one step. Times are in milliseconds. */
export type LapEvent =
  | { type: "started" }
  | { type: "checkpoint"; index: number; time: number }
  | { type: "finished"; time: number; splits: readonly number[] }
  | { type: "notCounted" };

export const NO_LAP: LapState = { running: false, steps: 0, startPart: 0, splits: [] };

/** Updates the lap after the car moved from one place to another in one step. */
export function stepLap(
  old: LapState,
  from: Point,
  to: Point,
  track: Track,
): { lap: LapState; event: LapEvent | null } {
  const lap = old.running ? { ...old, steps: old.steps + 1 } : old;
  const allPassed = lap.splits.length === track.checkpoints.length;

  const finishPart = crossing(track.finishLine, from, to);
  if (finishPart !== null) {
    // Every crossing starts a new lap, whether or not the old one counted.
    const newLap: LapState = { running: true, steps: 0, startPart: finishPart, splits: [] };
    if (!lap.running) {
      return { lap: newLap, event: { type: "started" } };
    }
    if (!allPassed) {
      return { lap: newLap, event: { type: "notCounted" } };
    }
    const time = lapTime(lap, finishPart);
    return { lap: newLap, event: { type: "finished", time, splits: lap.splits } };
  }

  if (lap.running && !allPassed) {
    // Only the next checkpoint in order can be passed.
    const index = lap.splits.length;
    const part = crossing(track.checkpoints[index], from, to);
    if (part !== null) {
      const time = lapTime(lap, part);
      return {
        lap: { ...lap, splits: [...lap.splits, time] },
        event: { type: "checkpoint", index, time },
      };
    }
  }

  return { lap, event: null };
}

/** Lap time in whole milliseconds, at a moment from 0 to 1 inside the newest step. */
export function lapTime(lap: LapState, part: number): number {
  const steps = lap.steps + part - lap.startPart;
  return Math.round((steps * 1000) / STEPS_PER_SECOND);
}

/**
 * Checks if a move goes forwards over a gate.
 * Returns when it happened, from 0 (start of the step) to 1 (end), or null.
 */
export function crossing(gate: Gate, from: Point, to: Point): number | null {
  // Dot products: how far in front of the gate we are. Negative means behind it.
  const before = (from.x - gate.x) * gate.forwardX + (from.y - gate.y) * gate.forwardY;
  const after = (to.x - gate.x) * gate.forwardX + (to.y - gate.y) * gate.forwardY;
  if (before >= 0 || after < 0) {
    return null; // Did not cross, or crossed backwards.
  }

  // From 0.2 m behind to 0.6 m in front: crossed at 0.2 / 0.8 = a quarter of the step.
  const part = -before / (after - before);

  // How far from the middle of the gate did we cross?
  const x = from.x + (to.x - from.x) * part - gate.x;
  const y = from.y + (to.y - from.y) * part - gate.y;
  const sideways = Math.abs(y * gate.forwardX - x * gate.forwardY);
  return sideways <= gate.halfWidth ? part : null;
}

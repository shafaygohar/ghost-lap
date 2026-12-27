import { STEP_TIME } from "@ghost-lap/simulation/config";
import { MAX_FRAME_TIME } from "../config";

/**
 * Decides how many simulation steps to run for each screen frame.
 * Think of a jar: every frame pours in some time, and every step takes
 * exactly 1/60 s out. Whatever is left waits for the next frame.
 */
export class FixedStepper {
  private leftover = 0;

  /** Adds one frame's time and returns how many steps are now due. */
  addFrame(frameTime: number): number {
    this.leftover += Math.min(frameTime, MAX_FRAME_TIME);
    const steps = Math.floor(this.leftover / STEP_TIME);
    this.leftover -= steps * STEP_TIME;
    return steps;
  }

  /** How far we are towards the next step, from 0 to 1. */
  get progress(): number {
    return this.leftover / STEP_TIME;
  }
}

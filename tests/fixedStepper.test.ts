import { describe, expect, it } from "vitest";
import { FixedStepper } from "../src/game/fixedStepper";

/** Pretends to be a screen and counts the simulation steps it causes. */
function countSteps(framesPerSecond: number, seconds: number): number {
  const stepper = new FixedStepper();
  let steps = 0;
  for (let i = 0; i < framesPerSecond * seconds; i++) {
    steps += stepper.addFrame(1 / framesPerSecond);
  }
  return steps;
}

describe("FixedStepper", () => {
  it("runs 60 steps per second on 60 Hz and 144 Hz screens", () => {
    // 10 seconds should be 600 steps. One step may still be waiting,
    // because adding up many fractions gives tiny rounding errors.
    for (const framesPerSecond of [60, 144]) {
      const steps = countSteps(framesPerSecond, 10);
      expect(steps).toBeGreaterThanOrEqual(599);
      expect(steps).toBeLessThanOrEqual(600);
    }
  });

  it("does not try to catch up after a long pause", () => {
    const stepper = new FixedStepper();
    expect(stepper.addFrame(60)).toBeLessThanOrEqual(15);
  });
});

import { describe, expect, it } from "vitest";
import { DRIVING, STEPS_PER_SECOND } from "../src/config";
import { step } from "../src/simulation/step";
import { START_STATE, type CarInput, type CarState } from "../src/simulation/types";

const NO_KEYS: CarInput = {
  accelerate: false,
  brake: false,
  left: false,
  right: false,
  handbrake: false,
};
// { ...NO_KEYS, accelerate: true } copies NO_KEYS and changes one value.
const ACCELERATE: CarInput = { ...NO_KEYS, accelerate: true };
const BRAKE: CarInput = { ...NO_KEYS, brake: true };

/** Holds the same keys for some seconds and returns the final state. */
function drive(start: CarState, input: CarInput, seconds: number): CarState {
  let state = start;
  for (let i = 0; i < seconds * STEPS_PER_SECOND; i++) {
    state = step(state, input);
  }
  return state;
}

// The car starts facing up, and up is negative y, so forward speed is -vy.
function forwardSpeed(state: CarState): number {
  return -state.vy;
}

describe("steering", () => {
  const LEFT: CarInput = { ...NO_KEYS, left: true };
  const RIGHT: CarInput = { ...NO_KEYS, right: true };

  it("does nothing when the car is stationary", () => {
    const after = drive(START_STATE, RIGHT, 2);
    expect(after).toEqual(START_STATE);
  });

  it("turns towards the key that is held", () => {
    const moving = drive(START_STATE, ACCELERATE, 1);
    expect(drive(moving, RIGHT, 0.5).x).toBeGreaterThan(1);
    expect(drive(moving, LEFT, 0.5).x).toBeLessThan(-1);
  });

  it("turns the nose the other way when reversing", () => {
    const reversing = drive(START_STATE, BRAKE, 1);
    const after = drive(reversing, { ...BRAKE, right: true }, 0.5);
    expect(after.heading).toBeLessThan(START_STATE.heading);
  });

  it("keeps sideways speed small thanks to normal grip", () => {
    const fast = drive(START_STATE, ACCELERATE, 5);
    const cornering = drive(fast, { ...ACCELERATE, right: true }, 1);
    const sideways =
      -Math.sin(cornering.heading) * cornering.vx + Math.cos(cornering.heading) * cornering.vy;
    expect(Math.abs(sideways)).toBeLessThan(DRIVING.topSpeed * 0.2);
  });
});

describe("driving in a straight line", () => {
  it("speeds up and moves forward when accelerating", () => {
    const after = drive(START_STATE, ACCELERATE, 1);
    expect(forwardSpeed(after)).toBeCloseTo(DRIVING.acceleration, 2);
    expect(after.y).toBeLessThan(0);
    expect(after.x).toBeCloseTo(0);
  });

  it("never goes faster than top speed", () => {
    const after = drive(START_STATE, ACCELERATE, 10);
    expect(forwardSpeed(after)).toBeCloseTo(DRIVING.topSpeed, 2);
  });

  it("brakes and then reverses, up to the reverse limit", () => {
    const fast = drive(START_STATE, ACCELERATE, 2);
    const braking = drive(fast, BRAKE, 0.5);
    expect(forwardSpeed(braking)).toBeLessThan(forwardSpeed(fast));

    const reversing = drive(fast, BRAKE, 10);
    expect(forwardSpeed(reversing)).toBeCloseTo(-DRIVING.topReverseSpeed, 2);
  });

  it("rolls to a complete stop when no key is held", () => {
    const moving = drive(START_STATE, ACCELERATE, 1);
    const stopped = drive(moving, NO_KEYS, 10);
    expect(forwardSpeed(stopped)).toBeCloseTo(0, 10);
  });

  it("does not change the old state", () => {
    const before = { ...START_STATE };
    step(START_STATE, ACCELERATE);
    expect(START_STATE).toEqual(before);
  });
});

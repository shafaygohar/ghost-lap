import { describe, expect, it } from "vitest";
import { DRIVING, STEPS_PER_SECOND } from "@ghost-lap/simulation/config";
import { step } from "@ghost-lap/simulation/step";
import { START_STATE, type CarInput, type CarState } from "@ghost-lap/simulation/types";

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

/** How fast the car slides across the road, to either side. */
function sidewaysSpeed(state: CarState): number {
  const rightX = -Math.sin(state.heading);
  const rightY = Math.cos(state.heading);
  return Math.abs(state.vx * rightX + state.vy * rightY);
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
    expect(sidewaysSpeed(cornering)).toBeLessThan(DRIVING.topSpeed * 0.2);
  });
});

describe("handbrake", () => {
  it("makes the car slide much more in a corner", () => {
    const fast = drive(START_STATE, ACCELERATE, 5);
    const corner: CarInput = { ...ACCELERATE, right: true };
    const normal = drive(fast, corner, 0.5);
    const drifting = drive(fast, { ...corner, handbrake: true }, 0.5);
    expect(sidewaysSpeed(drifting)).toBeGreaterThan(sidewaysSpeed(normal) * 2);
  });

  it("slows the car more than just rolling", () => {
    const fast = drive(START_STATE, ACCELERATE, 5);
    const rolling = drive(fast, NO_KEYS, 1);
    const braked = drive(fast, { ...NO_KEYS, handbrake: true }, 1);
    expect(forwardSpeed(braked)).toBeLessThan(forwardSpeed(rolling) - 1);
  });
});

describe("recovering from a drift", () => {
  const CORNER: CarInput = { ...ACCELERATE, right: true };

  it("brings grip back bit by bit after the handbrake is released", () => {
    const fast = drive(START_STATE, ACCELERATE, 5);
    const drifting = drive(fast, { ...CORNER, handbrake: true }, 0.5);
    expect(drifting.grip).toBe(DRIVING.handbrakeGrip);

    const recovering = drive(drifting, ACCELERATE, 0.1);
    expect(recovering.grip).toBeGreaterThan(DRIVING.handbrakeGrip);
    expect(recovering.grip).toBeLessThan(DRIVING.grip);

    const recovered = drive(drifting, ACCELERATE, 1);
    expect(recovered.grip).toBe(DRIVING.grip);
  });

  it("stops the slide within a second", () => {
    const fast = drive(START_STATE, ACCELERATE, 5);
    const drifting = drive(fast, { ...CORNER, handbrake: true }, 1);
    const recovered = drive(drifting, ACCELERATE, 1);
    expect(sidewaysSpeed(drifting)).toBeGreaterThan(5);
    expect(sidewaysSpeed(recovered)).toBeLessThan(1);
  });
});

describe("repeatability", () => {
  /** Drives a fixed list of keys that uses every part of the simulation. */
  function driveSameRoute(): CarState {
    let state = START_STATE;
    state = drive(state, ACCELERATE, 3);
    state = drive(state, { ...ACCELERATE, right: true, handbrake: true }, 0.7);
    state = drive(state, { ...ACCELERATE, left: true }, 1.3);
    state = drive(state, NO_KEYS, 0.4);
    state = drive(state, { ...BRAKE, left: true }, 2.5);
    return state;
  }

  it("gives exactly the same final state for the same keys", () => {
    expect(driveSameRoute()).toEqual(driveSameRoute());
  });
});

describe("driving in a straight line", () => {
  it("speeds up and moves forward when accelerating", () => {
    const after = drive(START_STATE, ACCELERATE, 1);
    expect(forwardSpeed(after)).toBeGreaterThan(DRIVING.acceleration * 0.8);
    expect(after.y).toBeLessThan(0);
    expect(after.x).toBeCloseTo(0);
  });

  it("gains less and less speed the faster it goes", () => {
    const speeds = [0, 1, 2, 3].map((seconds) => forwardSpeed(drive(START_STATE, ACCELERATE, seconds)));
    const gains = [1, 2, 3].map((second) => speeds[second] - speeds[second - 1]);
    expect(gains[1]).toBeLessThan(gains[0]);
    expect(gains[2]).toBeLessThan(gains[1]);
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

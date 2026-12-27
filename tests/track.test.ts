import { describe, expect, it } from "vitest";
import { DRIVING, TRACK } from "@ghost-lap/simulation/config";
import { step } from "@ghost-lap/simulation/step";
import { buildTrack, isOnRoad } from "@ghost-lap/simulation/track";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import { START_STATE, type CarInput, type CarState } from "@ghost-lap/simulation/types";

const track = buildTrack(FIRST_TRACK);
const ACCELERATE: CarInput = { accelerate: true, brake: false, left: false, right: false, handbrake: false };

describe("road or grass", () => {
  it("finds the road in the middle and just inside both edges", () => {
    expect(isOnRoad(track, { x: 0, y: -50 })).toBe(true);
    expect(isOnRoad(track, { x: 5.9, y: -50 })).toBe(true);
    expect(isOnRoad(track, { x: -5.9, y: -50 })).toBe(true);
  });

  it("finds grass just outside the edges and far away", () => {
    expect(isOnRoad(track, { x: 6.1, y: -50 })).toBe(false);
    expect(isOnRoad(track, { x: -6.1, y: -50 })).toBe(false);
    expect(isOnRoad(track, { x: 1000, y: 1000 })).toBe(false);
  });

  it("joins the last point to the first", () => {
    expect(isOnRoad(track, { x: 0, y: 25 })).toBe(true);
  });
});

describe("the first track", () => {
  it("starts on the road, behind the line and facing along it", () => {
    expect(isOnRoad(track, track.startCar)).toBe(true);
    // The road goes up, and up is negative y, so behind the line means a higher y.
    expect(track.startCar.x).toBeCloseTo(track.finishLine.x);
    expect(track.startCar.y).toBeCloseTo(track.finishLine.y + TRACK.startDistance);
    expect(track.finishLine.forwardY).toBeCloseTo(-1);
  });

  it("has perfectly straight road around the start", () => {
    const nearStart = track.centreLine.filter((point) => Math.abs(point.x) < 20 && Math.abs(point.y) < 30);
    expect(nearStart.length).toBeGreaterThan(20);
    for (const point of nearStart) {
      expect(point.x).toBeCloseTo(0);
    }
  });

  it("keeps every gate away from other parts of the road", () => {
    for (const gate of [track.finishLine, ...track.checkpoints]) {
      for (const side of [-1, 1]) {
        const end = {
          x: gate.x - gate.forwardY * gate.halfWidth * side,
          y: gate.y + gate.forwardX * gate.halfWidth * side,
        };
        expect(isOnRoad(track, end)).toBe(false);
      }
    }
  });
});

describe("driving on grass", () => {
  function driveOnGrass(start: CarState, seconds: number): CarState {
    let car = start;
    for (let i = 0; i < seconds * 60; i++) {
      car = step(car, ACCELERATE, "grass");
    }
    return car;
  }

  it("slows a fast car down to the grass limit, but not at once", () => {
    const fast = { ...START_STATE, vy: -DRIVING.topSpeed };
    expect(-driveOnGrass(fast, 0.1).vy).toBeGreaterThan(30);
    expect(-driveOnGrass(fast, 5).vy).toBeCloseTo(DRIVING.grassTopSpeed, 2);
  });

  it("never stops the car: it can always drive away", () => {
    expect(-driveOnGrass(START_STATE, 3).vy).toBeCloseTo(DRIVING.grassTopSpeed, 2);
  });

  it("lowers grip, which comes back on the road", () => {
    const onGrass = driveOnGrass(START_STATE, 0.1);
    expect(onGrass.grip).toBe(DRIVING.grassGrip);
    let car = onGrass;
    for (let i = 0; i < 60; i++) {
      car = step(car, ACCELERATE, "road");
    }
    expect(car.grip).toBe(DRIVING.grip);
  });
});

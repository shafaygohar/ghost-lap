import { describe, expect, it } from "vitest";
import { DRIVING } from "@ghost-lap/simulation/config";
import { steerDirection, steeringStrength } from "@ghost-lap/simulation/steering";

describe("steeringStrength", () => {
  it("is 0 when the car is parked", () => {
    expect(steeringStrength(0)).toBeCloseTo(0);
  });

  it("is half when the speed is half of fullSteeringSpeed", () => {
    expect(steeringStrength(DRIVING.fullSteeringSpeed / 2)).toBeCloseTo(0.5);
  });

  it("is full at fullSteeringSpeed", () => {
    expect(steeringStrength(DRIVING.fullSteeringSpeed)).toBeCloseTo(1);
  });

  it("is weaker at top speed", () => {
    const expected = 1 - DRIVING.steeringLostAtTopSpeed;
    expect(steeringStrength(DRIVING.topSpeed)).toBeCloseTo(expected);
  });
});

describe("steerDirection", () => {
  it("is 0 when no key is held", () => {
    expect(steerDirection(false, false)).toBe(0);
  });

  it("is -1 when left is held", () => {
    expect(steerDirection(true, false)).toBe(-1);
  });

  it("is 1 when right is held", () => {
    expect(steerDirection(false, true)).toBe(1);
  });

  it("is 0 when both are held", () => {
    expect(steerDirection(true, true)).toBe(0);
  });
});

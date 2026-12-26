import { describe, expect, it } from "vitest";
import { lerp } from "../src/render/interpolate";

describe("lerp", () => {
  it("gives the start when the amount is 0", () => {
    expect(lerp(10, 20, 0)).toBeCloseTo(10);
  });

  it("gives the end when the amount is 1", () => {
    expect(lerp(10, 20, 1)).toBeCloseTo(20);
  });

  it("gives a point in between", () => {
    expect(lerp(10, 20, 0.5)).toBeCloseTo(15);
    expect(lerp(100, 200, 0.25)).toBeCloseTo(125);
  });
});

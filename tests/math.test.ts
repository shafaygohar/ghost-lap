import { describe, expect, it } from "vitest";
import { clamp } from "../src/simulation/math";
import { cos, sin } from "../src/simulation/trig";

describe("clamp", () => {
  it("keeps a value that is already in range", () => {
    expect(clamp(20, 0, 40)).toBe(20);
  });

  it("raises a value that is too small", () => {
    expect(clamp(-5, 0, 40)).toBe(0);
  });

  it("lowers a value that is too big", () => {
    expect(clamp(55, 0, 40)).toBe(40);
  });
});

describe("sin and cos table", () => {
  it("is very close to the real sin and cos, also for negative angles", () => {
    for (let angle = -20; angle <= 20; angle += 0.01) {
      expect(Math.abs(sin(angle) - Math.sin(angle))).toBeLessThan(0.000001);
      expect(Math.abs(cos(angle) - Math.cos(angle))).toBeLessThan(0.000001);
    }
  });
});

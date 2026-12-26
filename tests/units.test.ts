import { describe, expect, it } from "vitest";
import { toKmh } from "../src/render/units";

describe("toKmh", () => {
  it("keeps zero as zero", () => {
    expect(toKmh(0)).toBe(0);
  });

  it("converts metres per second to km/h", () => {
    // toBeCloseTo allows tiny rounding errors, like comparing doubles in C++.
    expect(toKmh(10)).toBeCloseTo(36);
    expect(toKmh(40)).toBeCloseTo(144);
  });
});

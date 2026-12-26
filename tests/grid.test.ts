import { describe, expect, it } from "vitest";
import { firstGridLine } from "../src/render/grid";

describe("firstGridLine", () => {
  it("finds the next line after the edge", () => {
    expect(firstGridLine(23, 10)).toBeCloseTo(30);
  });

  it("uses the edge itself when a line is exactly there", () => {
    expect(firstGridLine(20, 10)).toBeCloseTo(20);
  });

  it("works left of zero", () => {
    expect(firstGridLine(-23, 10)).toBeCloseTo(-20);
  });
});

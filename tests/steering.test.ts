import { describe, expect, it } from "vitest";
import { steerDirection } from "../src/simulation/steering";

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

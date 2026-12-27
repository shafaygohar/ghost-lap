import { describe, expect, it } from "vitest";
import { START_STATE } from "@ghost-lap/simulation/types";
import { FpsCounter } from "../src/render/fps";
import { sidewaysSpeed, totalSpeed } from "../src/render/hud";

describe("speed readings", () => {
  it("combines both directions into one total speed", () => {
    expect(totalSpeed({ ...START_STATE, vx: 3, vy: -4 })).toBeCloseTo(5);
  });

  it("splits off only the sideways part", () => {
    // The car points up, so moving right is sideways and moving up is not.
    expect(sidewaysSpeed({ ...START_STATE, vx: 3, vy: -4 })).toBeCloseTo(3, 4);
    expect(sidewaysSpeed({ ...START_STATE, vx: -3, vy: -4 })).toBeCloseTo(-3, 4);
  });
});

describe("FpsCounter", () => {
  it.each([60, 144])("measures a %i Hz screen", (screenRate) => {
    const counter = new FpsCounter();
    let fps = 0;
    for (let i = 0; i < screenRate * 2; i++) {
      fps = counter.addFrame(1 / screenRate);
    }
    expect(fps).toBeCloseTo(screenRate);
  });
});

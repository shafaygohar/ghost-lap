import { describe, expect, it } from "vitest";
import { engineSpeed, nextGear } from "../src/audio/engine";
import { keyToPitch } from "../src/audio/notes";
import { BARS, STEPS_PER_BAR, TUNE } from "../src/audio/song";
import { screechAmount } from "../src/audio/tyres";
import { SKID } from "../src/config";

describe("the gears", () => {
  it("shift up through every gear while speeding up", () => {
    let gear = 0;
    const used = new Set([gear]);
    for (let speed = 0; speed <= 1; speed += 0.01) {
      gear = nextGear(gear, speed, 5);
      used.add(gear);
    }
    expect([...used]).toEqual([0, 1, 2, 3, 4]);
  });

  it("do not jump back and forth at a shifting point", () => {
    const up = nextGear(0, 0.21, 5);
    expect(up).toBe(1);
    expect(nextGear(up, 0.19, 5)).toBe(1);
    expect(nextGear(up, 0.1, 5)).toBe(0);
  });

  it("stay in range, even with a boost", () => {
    expect(nextGear(4, 1.25, 5)).toBe(4);
    expect(nextGear(0, 0, 5)).toBe(0);
  });

  it("make the engine turn slower after shifting up", () => {
    expect(engineSpeed(1, 0.2, 5)).toBeLessThan(engineSpeed(0, 0.2, 5));
  });
});

describe("the last gear", () => {
  it("keeps rising up to top speed, but ends lower than the other gears", () => {
    expect(engineSpeed(4, 1, 5)).toBeGreaterThan(engineSpeed(4, 0.95, 5));
    expect(engineSpeed(4, 1, 5)).toBeLessThan(engineSpeed(3, 0.8, 5));
    expect(engineSpeed(4, 1.2, 5)).toBeGreaterThan(engineSpeed(4, 1, 5));
  });
});

describe("the tyres", () => {
  it("screech only in a real slide, to both sides", () => {
    expect(screechAmount(SKID.minSidewaysSpeed)).toBe(0);
    expect(screechAmount(-SKID.minSidewaysSpeed - 3)).toBeGreaterThan(0);
    expect(screechAmount(100)).toBe(1);
  });
});

describe("the song", () => {
  it("has a tune with 16 steps for every bar", () => {
    expect(TUNE.length).toBe(BARS.length);
    for (const bar of TUNE) {
      expect(bar.length).toBe(STEPS_PER_BAR);
    }
  });

  it("uses the right pitches", () => {
    expect(keyToPitch(69)).toBe(440);
    expect(keyToPitch(57)).toBe(220);
  });
});

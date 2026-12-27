import { describe, expect, it } from "vitest";
import { DRIVING } from "@ghost-lap/simulation/config";
import { steeringStrength } from "@ghost-lap/simulation/steering";
import { step } from "@ghost-lap/simulation/step";
import type { CarInput, CarState } from "@ghost-lap/simulation/types";
import { buildTrack } from "@ghost-lap/simulation/track";
import { CARS } from "../src/cars";
import { COURSES } from "../src/courses";
import { robotDrive } from "./testDriver";

const [ember, needle, gecko] = CARS;
const FULL_SPEED: CarInput = { accelerate: true, brake: false, left: false, right: false, handbrake: false };

/** How quickly a car can turn at this speed, in radians per second. */
function turning(car: (typeof CARS)[number], speed: number): number {
  return car.driving.turnRate * steeringStrength(speed, car.driving);
}

/** Seconds from standing still to top speed. */
function timeToTopSpeed({ driving }: (typeof CARS)[number]): number {
  let state: CarState = { x: 0, y: 0, vx: 0, vy: 0, heading: 0, grip: driving.grip, boost: 0 };
  let steps = 0;
  while (state.vx < driving.topSpeed - 0.01 && steps < 1000) {
    state = step(state, FULL_SPEED, "road", driving);
    steps++;
  }
  return steps / 60;
}

describe("the cars", () => {
  it("the first car drives with the basic numbers", () => {
    expect(ember.driving).toBe(DRIVING);
  });

  it("the new cars are faster, the Needle most of all", () => {
    expect(gecko.driving.topSpeed).toBeGreaterThan(ember.driving.topSpeed);
    expect(needle.driving.topSpeed).toBeGreaterThan(gecko.driving.topSpeed);
  });

  it("the Gecko corners best at every speed", () => {
    for (let speed = 5; speed <= 40; speed += 5) {
      expect(turning(gecko, speed)).toBeGreaterThan(turning(ember, speed));
      expect(turning(gecko, speed)).toBeGreaterThan(turning(needle, speed));
    }
  });

  it("the Gecko reaches top speed first, then Ember, then the Needle", () => {
    expect(timeToTopSpeed(gecko)).toBeLessThan(timeToTopSpeed(ember) - 0.5);
    expect(timeToTopSpeed(ember)).toBeLessThan(timeToTopSpeed(needle) - 0.5);
  });

  it("have different ids, so their best laps are saved apart", () => {
    expect(new Set(CARS.map((car) => car.id)).size).toBe(CARS.length);
  });
});

describe.each(CARS)("$name", (car) => {
  it.each(COURSES)("can finish a lap on $name", ({ data }) => {
    const laps = robotDrive(buildTrack(data), 65, car.driving).events.filter((event) => event.type === "finished");
    expect(laps.length).toBeGreaterThan(0);
  });
});

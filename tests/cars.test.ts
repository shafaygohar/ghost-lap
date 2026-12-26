import { describe, expect, it } from "vitest";
import { CARS } from "../src/cars";
import { COURSES } from "../src/courses";
import { DRIVING } from "../src/config";
import { steeringStrength } from "../src/simulation/steering";
import { buildTrack } from "../src/simulation/track";
import { robotDrive } from "./testDriver";

const [ember, needle, gecko] = CARS;

/** How quickly a car can turn at this speed, in radians per second. */
function turning(car: (typeof CARS)[number], speed: number): number {
  return car.driving.turnRate * steeringStrength(speed, car.driving);
}

describe("the cars", () => {
  it("the first car still drives with the original numbers", () => {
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

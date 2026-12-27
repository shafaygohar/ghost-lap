import { describe, expect, it } from "vitest";
import { BOOST, DRIVING, GECKO_DRIVING, NEEDLE_DRIVING, STEPS_PER_SECOND } from "@ghost-lap/simulation/config";
import { BOOST_STEPS, boostPower, isOnBoostPad } from "@ghost-lap/simulation/boost";
import { NO_LAP } from "@ghost-lap/simulation/lap";
import { stepRace, type RaceState } from "@ghost-lap/simulation/race";
import { step } from "@ghost-lap/simulation/step";
import { buildTrack } from "@ghost-lap/simulation/track";
import { CANYON_TRACK } from "@ghost-lap/simulation/tracks/canyon";
import { DOCKS_TRACK } from "@ghost-lap/simulation/tracks/docks";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import { PINES_TRACK } from "@ghost-lap/simulation/tracks/pines";
import { START_STATE, type CarInput, type CarState } from "@ghost-lap/simulation/types";

const ACCELERATE: CarInput = { accelerate: true, brake: false, left: false, right: false, handbrake: false };
const BRAKE: CarInput = { ...ACCELERATE, accelerate: false, brake: true };
/** Driving upwards at top speed, with a full boost. */
const BOOSTED: CarState = { ...START_STATE, vy: -DRIVING.topSpeed, boost: BOOST_STEPS };

function drive(car: CarState, input: CarInput, seconds: number, surface: "road" | "grass" = "road"): CarState {
  for (let i = 0; i < Math.round(seconds * STEPS_PER_SECOND); i++) {
    car = step(car, input, surface);
  }
  return car;
}

describe("a boost", () => {
  it("lets the car go faster than its top speed", () => {
    expect(-drive(BOOSTED, ACCELERATE, 0.9).vy).toBeCloseTo(DRIVING.topSpeed + BOOST.extraSpeed);
  });

  it("ends after its time, back at normal top speed", () => {
    const after = drive(BOOSTED, ACCELERATE, BOOST.time + 0.05);
    expect(after.boost).toBe(0);
    expect(-after.vy).toBeCloseTo(DRIVING.topSpeed);
  });

  it("fades out gently instead of stopping at once", () => {
    let car = BOOSTED;
    for (let i = 0; i < BOOST_STEPS + 5; i++) {
      const next = step(car, ACCELERATE);
      expect(car.vy - next.vy).toBeGreaterThan(-1);
      car = next;
    }
    expect(boostPower(BOOST_STEPS)).toBe(1);
    expect(boostPower(0)).toBe(0);
  });

  it("does not stop the brakes from working", () => {
    expect(-drive(BOOSTED, BRAKE, 0.5).vy).toBeCloseTo(DRIVING.topSpeed - DRIVING.brakeStrength * 0.5);
  });

  it("is no shortcut over grass, with any car", () => {
    expect(-drive(BOOSTED, ACCELERATE, 1, "grass").vy).toBeLessThan(-BOOSTED.vy);
    for (const driving of [DRIVING, NEEDLE_DRIVING, GECKO_DRIVING]) {
      expect(driving.acceleration + BOOST.extraAcceleration).toBeLessThan(driving.grassDrag);
    }
  });
});

describe.each([CANYON_TRACK, DOCKS_TRACK, PINES_TRACK])("boost pads on $id", (data) => {
  const track = buildTrack(data);

  it("give a boost to a car that touches them, but not to one beside them", () => {
    expect(track.boostPads.length).toBeGreaterThan(0);
    for (const pad of track.boostPads) {
      const race: RaceState = { car: { ...START_STATE, x: pad.x, y: pad.y }, lap: NO_LAP };
      expect(stepRace(race, ACCELERATE, track).race.car.boost).toBe(BOOST_STEPS - 1);

      const reach = pad.halfWidth + BOOST.padMargin + 0.1;
      expect(isOnBoostPad(track, { x: pad.x - pad.forwardY * reach, y: pad.y + pad.forwardX * reach })).toBe(false);
    }
  });

  it("lie completely on the road, on a long straight", () => {
    for (const pad of track.boostPads) {
      // Follow the pad's direction. The road must still be there when the boost starts to fade.
      const boostedMetres = (DRIVING.topSpeed + BOOST.extraSpeed) * (BOOST.time - BOOST.fadeTime);
      for (let metres = -20; metres <= boostedMetres; metres += 2) {
        const x = pad.x + pad.forwardX * metres;
        const y = pad.y + pad.forwardY * metres;
        const nearest = Math.min(...track.centreLine.map((point) => Math.hypot(point.x - x, point.y - y)));
        expect(nearest).toBeLessThan(track.roadWidth / 2 - pad.halfWidth + 1);
      }
    }
  });
});

it("Maple Ring has no boost pads", () => {
  expect(buildTrack(FIRST_TRACK).boostPads).toEqual([]);
});

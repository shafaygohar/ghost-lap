import { describe, expect, it } from "vitest";
import { MAX_RUN_STEPS } from "@ghost-lap/simulation/config";
import { packKeys, Recorder, restoreKeys, unpackKeys } from "@ghost-lap/simulation/recording";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { buildTrack } from "@ghost-lap/simulation/track";
import type { CarInput, CarState } from "@ghost-lap/simulation/types";
import { CARS } from "../src/cars";
import { GHOST } from "../src/config";
import { COURSES } from "../src/courses";
import { Ghost, replayRun, type GhostLap } from "../src/game/ghost";
import { TrackProgress } from "../src/game/trackProgress";
import { robotDrive } from "./testDriver";

const [ember] = CARS;
const maple = buildTrack(COURSES[0].data);

function compress(keys: number[]): readonly number[] | null {
  const recorder = new Recorder();
  keys.forEach((key) => recorder.addStep(key));
  return recorder.recording;
}

/** Drives with these inputs. Also returns the step in which each lap finished. */
function driveRun(inputs: CarInput[], track = maple, driving = ember.driving) {
  let race = startRace(track, driving);
  const cars: CarState[] = [];
  const laps: { time: number; step: number }[] = [];
  inputs.forEach((input, step) => {
    const result = stepRace(race, input, track, driving);
    race = result.race;
    cars.push(race.car);
    if (result.event?.type === "finished") {
      laps.push({ time: result.event.time, step });
    }
  });
  return { cars, laps };
}

/** The ghost lap of the given lap of a robot drive, counted from 0. */
function robotLap(lapNumber: number): GhostLap {
  const { inputs } = robotDrive(maple, 40 * (lapNumber + 1), ember.driving);
  const { step } = driveRun(inputs).laps[lapNumber];
  return replayRun(inputs.slice(0, step + 1).map(packKeys), maple, ember.driving)!;
}

describe("recording", () => {
  it("packs and unpacks every combination of keys", () => {
    for (let keys = 0; keys < 32; keys++) {
      expect(packKeys(unpackKeys(keys))).toBe(keys);
    }
  });

  it("compresses repeated keys and restores them", () => {
    const keys = [1, 1, 1, 1, 1, 5, 5, 5, 1];
    expect(compress(keys)).toEqual([1, 5, 5, 3, 1, 1]);
    expect(restoreKeys(compress(keys))).toEqual(keys);
  });

  it("stops recording when a run gets too long, until the next restart", () => {
    const recorder = new Recorder();
    for (let i = 0; i < MAX_RUN_STEPS; i++) {
      recorder.addStep(1);
    }
    expect(recorder.recording).toEqual([1, MAX_RUN_STEPS]);
    recorder.addStep(1);
    expect(recorder.recording).toBeNull();
    recorder.clear();
    recorder.addStep(2);
    expect(recorder.recording).toEqual([2, 1]);
  });

  it.each([
    [undefined],
    [null],
    ["1,5"],
    [[]],
    [[1]],
    [[32, 5]],
    [[-1, 5]],
    [[1.5, 5]],
    [[1, 0]],
    [[1, -3]],
    [[1, "5"]],
    [[1, null]],
    [[1, 1e15]],
    [[1, MAX_RUN_STEPS, 2, 1]],
  ])("rejects damaged data: %j", (data) => {
    expect(restoreKeys(data)).toBeNull();
  });
});

describe.each(CARS)("replaying $name", (car) => {
  it.each(COURSES)("on $name gives exactly the same drive and lap time", ({ data }) => {
    const track = buildTrack(data);
    const { inputs } = robotDrive(track, 45, car.driving);
    const { cars, laps } = driveRun(inputs, track, car.driving);
    const keys = restoreKeys(compress(inputs.slice(0, laps[0].step + 1).map(packKeys)))!;

    const again = driveRun(keys.map(unpackKeys), buildTrack(data), car.driving);
    expect(again.cars).toEqual(cars.slice(0, keys.length));
    expect(replayRun(keys, buildTrack(data), car.driving)?.time).toBe(laps[0].time);
  });
});

describe("the physics version", () => {
  // If this fails, the driving or a track changed. Old ghosts would then drive into the grass.
  // Raise the car's version in cars.ts (or LAP_RULES_VERSION, or the track's layout), then update the times.
  it("still belongs to this driving", () => {
    const times = CARS.map((car) =>
      COURSES.map(({ data }) => {
        const { events } = robotDrive(buildTrack(data), 45, car.driving);
        const lap = events.find((event) => event.type === "finished");
        return lap?.type === "finished" ? lap.time : null;
      }),
    );
    expect(times).toEqual([
      [37358, 39127, 37837, 38612],
      [32795, 33285, 32962, 32704],
      [31783, 33816, 32494, 33487],
    ]);
  });
});

describe("the ghost", () => {
  it("cannot be made from a run without a finished lap at its end", () => {
    expect(replayRun([1, 1, 1], maple, ember.driving)).toBeNull();
    expect(replayRun([], maple, ember.driving)).toBeNull();
  });

  it.each([0, 2])("starts lap %i at the line, and finishes in exactly its lap time", (lapNumber) => {
    const lap = robotLap(lapNumber);
    const ghost = new Ghost(lap, maple, ember.driving);
    const { finishLine } = maple;
    const metresPastLine = () =>
      (ghost.car.x - finishLine.x) * finishLine.forwardX + (ghost.car.y - finishLine.y) * finishLine.forwardY;

    ghost.driveUntil(0);
    expect(metresPastLine()).toBeCloseTo(0, 6);

    const lapSteps = (lap.time * 60) / 1000;
    ghost.driveUntil(lapSteps - 0.1);
    expect(ghost.finished).toBe(false);
    ghost.driveUntil(lapSteps);
    expect(ghost.finished).toBe(true);
    // Lap times are rounded to milliseconds, so the ghost can be a few centimetres off.
    expect(Math.abs(metresPastLine())).toBeLessThan(0.05);
  });

  it("starts a third lap at speed, but a first lap slowly", () => {
    const speed = ({ start }: GhostLap) => Math.hypot(start.car.vx, start.car.vy);
    expect(speed(robotLap(2))).toBeGreaterThan(speed(robotLap(0)) + 5);
  });

  it("drives the same way at any frame rate, and again after a restart", () => {
    const lap = robotLap(0);
    const smooth = new Ghost(lap, maple, ember.driving);
    const jumpy = new Ghost(lap, maple, ember.driving);
    for (let steps = 0; steps <= 600; steps += 0.25) {
      smooth.driveUntil(steps);
    }
    jumpy.driveUntil(600);
    expect(jumpy.car).toEqual(smooth.car);

    jumpy.restart();
    expect(jumpy.car).toEqual(lap.start.car);
    jumpy.driveUntil(600);
    expect(jumpy.car).toEqual(smooth.car);
  });

  it("knows when it reached every place on the track", () => {
    const lap = robotLap(0);
    const ghost = new Ghost(lap, maple, ember.driving);
    let last = -1;
    for (let place = 0; place <= maple.centreLine.length; place += 10) {
      const time = ghost.timeAt(place);
      expect(time).toBeGreaterThan(last);
      last = time;
    }
    const end = ghost.timeAt(maple.centreLine.length);
    expect(end).toBeGreaterThan(last);
    expect(Math.abs(end - (lap.time * 60) / 1000)).toBeLessThan(1.01);
  });
});

describe("progress along the track", () => {
  it.each(COURSES)("follows every point of the line on $name", ({ data }) => {
    const track = buildTrack(data);
    const progress = new TrackProgress(track);
    track.centreLine.forEach((point, index) => {
      expect(progress.update(point)).toBeCloseTo(index, 6);
    });
  });

  it("does not jump to a far part of the track, but a checkpoint moves it", () => {
    const progress = new TrackProgress(maple);
    const farAway = maple.centreLine[500];
    expect(progress.update(farAway)).toBeLessThanOrEqual(GHOST.searchPieces + 1);
    const gate = maple.checkpoints[3];
    progress.goTo(gate);
    expect(maple.centreLine[Math.round(progress.update(gate))]).toEqual({ x: gate.x, y: gate.y });
  });
});

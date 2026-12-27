import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { buildTrack } from "@ghost-lap/simulation/track";
import type { CarInput } from "@ghost-lap/simulation/types";
import { CARS } from "../src/cars";
import { COURSES } from "../src/courses";
import { replayRun } from "../src/game/ghost";
import { formatTime } from "../src/game/lapBoard";
import { loadLap } from "../src/game/storage";
import type { Scene } from "../src/render/renderer";
import { Session } from "../src/session";
import { robotDrive, robotInput } from "./testDriver";

// These tests drive the real game, only without a screen.
// Smoke needs a canvas to paint its puffs, so an empty stand-in takes its place.
vi.mock("../src/render/smoke", () => ({
  Smoke: class {
    addStep(): void {}
    update(): void {}
  },
}));

const [ember, needle] = CARS;
const [maple] = COURSES;
const KEY = "ghost-lap:best:first-track";
const NO_KEYS: CarInput = { accelerate: false, brake: false, left: false, right: false, handbrake: false };
/** Enough for one lap and the start of the next. */
const ONE_LAP = robotDrive(buildTrack(maple.data), 39, ember.driving).inputs;
/** A slower lap: the robot falls asleep on the road for a moment. */
const SLOW_LAP = driveSleepyLap();

function driveSleepyLap(): CarInput[] {
  const track = buildTrack(maple.data);
  const inputs: CarInput[] = [];
  let race = startRace(track, ember.driving);
  for (let i = 0; i < 41 * 60; i++) {
    const asleep = i > 180 && i < 260;
    const input = { ...robotInput(race, track, ember.driving), ...(asleep ? { accelerate: false } : {}) };
    race = stepRace(race, input, track, ember.driving).race;
    inputs.push(input);
  }
  return inputs;
}

const saved = new Map<string, string>();

beforeEach(() => {
  saved.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

function newSession(rival = ember): Session {
  const session = new Session(maple, ember, () => {});
  session.raceAgainst(rival);
  return session;
}

/** Drives one step per frame, and calls look after every frame. */
function drive(session: Session, inputs: CarInput[], look: (scene: Scene) => void = () => {}): void {
  for (const input of inputs) {
    // A little more than one step, so that rounding never skips one.
    session.update(input, 1 / 60 + 1e-9);
    look(session.makeScene(input, 1 / 60, null, false));
  }
}

function lookAt(session: Session): Scene {
  return session.makeScene(NO_KEYS, 0, null, false);
}

/** Changes the saved text of the first car on the first track. */
function changeSaved(change: (data: Record<string, unknown>) => void): void {
  const data = JSON.parse(saved.get(KEY)!);
  change(data);
  saved.set(KEY, JSON.stringify(data));
}

describe("racing a ghost", () => {
  it("has no ghost at first, and the first lap becomes the ghost at once", () => {
    const session = newSession();
    expect(lookAt(session).ghost).toBeNull();
    expect(lookAt(session).gap).toBeNull();
    drive(session, ONE_LAP);
    expect(lookAt(session).ghost).not.toBeNull();
    expect(lookAt(session).gap).not.toBeNull();
  });

  it("an identical lap stays level with the ghost all the way", () => {
    drive(newSession(), ONE_LAP);
    const session = newSession();
    let frames = 0;
    let furthest = 0;
    let largestGap = 0;
    drive(session, ONE_LAP, ({ car, ghost, gap, board }) => {
      const inFirstLap = board.last === null;
      if (ghost !== null && gap !== null && inFirstLap) {
        frames++;
        furthest = Math.max(furthest, Math.hypot(car.x - ghost.car.x, car.y - ghost.car.y));
        largestGap = Math.max(largestGap, Math.abs(gap));
      }
    });
    expect(frames).toBeGreaterThan(2000);
    expect(furthest).toBeLessThan(0.001);
    expect(largestGap).toBeLessThan(35); // milliseconds
  });

  it("shows plus when behind, and minus when ahead", () => {
    drive(newSession(), ONE_LAP);
    const behind = newSession();
    drive(behind, SLOW_LAP.slice(0, 720));
    expect(lookAt(behind).gap).toBeGreaterThan(100);

    saved.clear();
    drive(newSession(), SLOW_LAP);
    const ahead = newSession();
    drive(ahead, ONE_LAP.slice(0, 720));
    expect(lookAt(ahead).gap).toBeLessThan(-100);
  });

  it("a restart puts the ghost back too, and it waits for the player", () => {
    drive(newSession(), ONE_LAP);
    const session = newSession();
    const start = lookAt(session).ghost!.car;
    drive(session, ONE_LAP.slice(0, 900));
    expect(lookAt(session).ghost!.car).not.toEqual(start);
    session.restart();
    drive(session, Array<CarInput>(200).fill(NO_KEYS));
    expect(lookAt(session).ghost!.car).toEqual(start);
    expect(lookAt(session).gap).toBeNull();
  });

  it("G hides the ghost, but the gap stays", () => {
    drive(newSession(), ONE_LAP);
    const session = newSession();
    drive(session, ONE_LAP.slice(0, 600));
    session.ghostVisible = false;
    expect(lookAt(session).ghost).toBeNull();
    expect(lookAt(session).gap).not.toBeNull();
  });

  it("the ghost does not change the player's drive", () => {
    const alone = newSession();
    drive(alone, ONE_LAP.slice(0, 1200));
    const car = lookAt(alone).car;
    drive(newSession(), ONE_LAP);
    const together = newSession();
    drive(together, ONE_LAP.slice(0, 1200));
    expect(lookAt(together).ghost).not.toBeNull();
    expect(lookAt(together).car).toEqual(car);
  });

  it("can race the ghost of another car", () => {
    const needleLap = robotDrive(buildTrack(maple.data), 35, needle.driving).inputs;
    const other = new Session(maple, needle, () => {});
    other.raceAgainst(needle);
    drive(other, needleLap);

    expect(lookAt(newSession()).ghost).toBeNull();
    const session = newSession(needle);
    drive(session, ONE_LAP.slice(0, 1500));
    // The Needle is much faster, so the player is behind.
    expect(lookAt(session).gap).toBeGreaterThan(300);
    // A best lap with the own car is saved, but does not replace the chosen ghost.
    drive(session, ONE_LAP.slice(1500));
    expect(loadLap(maple.data, ember).ghost).toBe("ready");
    expect(loadLap(maple.data, needle).best!.time).toBeLessThan(loadLap(maple.data, ember).best!.time);
  });
});

describe("racing another player", () => {
  it("shows the time to beat, and keeps that ghost after a new own best lap", () => {
    // The other player's lap is driven and saved like any other, and then forgotten in this browser.
    drive(newSession(), SLOW_LAP);
    const online = replayRun(loadLap(maple.data, ember).keys!, buildTrack(maple.data), ember.driving)!;
    saved.clear();

    const session = new Session(maple, ember, () => {});
    session.raceAgainst(ember, online);
    expect(lookAt(session).board.notice?.text).toBe(`BEAT ${formatTime(online.time)}`);
    drive(session, ONE_LAP);
    expect(loadLap(maple.data, ember).best!.time).toBeLessThan(online.time);

    // The second race is level with the ghost of the other player, not with the own lap.
    session.restart();
    drive(session, SLOW_LAP.slice(0, 1200));
    expect(lookAt(session).gap).toBeCloseTo(0, 6);

    session.raceAgainst(ember);
    drive(session, SLOW_LAP.slice(0, 1200));
    expect(lookAt(session).gap).toBeGreaterThan(100);
  });
});

describe("saving ghosts", () => {
  it("only a faster lap replaces the ghost, and time and ghost always belong together", () => {
    drive(newSession(), SLOW_LAP);
    const slow = saved.get(KEY)!;
    drive(newSession(), ONE_LAP);
    const fast = saved.get(KEY)!;
    expect(JSON.parse(fast).time).toBeLessThan(JSON.parse(slow).time);
    expect(JSON.parse(fast).recording).not.toEqual(JSON.parse(slow).recording);

    drive(newSession(), SLOW_LAP);
    expect(saved.get(KEY)).toBe(fast);
    drive(newSession(), ONE_LAP); // Exactly as fast is not faster.
    expect(saved.get(KEY)).toBe(fast);
  });

  it("saves a new best lap before telling the game about it, so it can be sent to the server", () => {
    const savedTimes: (number | undefined)[] = [];
    const session = new Session(maple, ember, (_, isNewBest) => {
      if (isNewBest) {
        savedTimes.push(loadLap(maple.data, ember).best?.time);
      }
    });
    session.raceAgainst(ember);
    drive(session, ONE_LAP);
    expect(savedTimes).toEqual([loadLap(maple.data, ember).best!.time]);
  });

  it("saves the whole run, so a ghost from the third lap still works after a reload", () => {
    // The robot's third lap on this track is its fastest.
    const threeLaps = robotDrive(buildTrack(maple.data), 113, ember.driving).inputs;
    drive(newSession(), threeLaps);
    const session = newSession();
    expect(lookAt(session).board.best!.time).toBe(36898);
    expect(lookAt(session).ghost).not.toBeNull();
    expect(saved.get(KEY)!.length).toBeLessThan(40_000);
  });

  it.each([
    ["the car", (data: Record<string, unknown>) => (data.car = 0)],
    ["the driving rules", (data: Record<string, unknown>) => (data.version = 0)],
    ["the track", (data: Record<string, unknown>) => (data.layout = 0)],
  ])("does not play a ghost from before %s changed, and says so", (_name, change) => {
    drive(newSession(), ONE_LAP);
    changeSaved(change);
    const scene = lookAt(newSession());
    expect(scene.ghost).toBeNull();
    expect(scene.board.best).toBeNull();
    expect(scene.board.notice?.text).toBe("OLD BEST LAP IS OUTDATED");
  });

  it("keeps an old best time that has no recording", () => {
    drive(newSession(), ONE_LAP);
    changeSaved((data) => delete data.recording);
    const scene = lookAt(newSession());
    expect(loadLap(maple.data, ember).ghost).toBe("none");
    expect(scene.board.best).not.toBeNull();
    expect(scene.ghost).toBeNull();
    expect(scene.board.notice).toBeNull();
  });

  it.each([
    ["broken", (data: Record<string, unknown>) => (data.recording = "oops")],
    ["huge", (data: Record<string, unknown>) => (data.recording = [1, 1e15])],
    ["from another drive", (data: Record<string, unknown>) => (data.recording = [1, 500])],
    ["not the saved time", (data: Record<string, unknown>) => (data.time = Number(data.time) - 1)],
  ])("a recording that is %s is not played, but the time stays", (_name, change) => {
    drive(newSession(), ONE_LAP);
    changeSaved(change);
    const scene = lookAt(newSession());
    expect(scene.ghost).toBeNull();
    expect(scene.board.best).not.toBeNull();
    expect(scene.board.notice?.text).toBe("GHOST IS DAMAGED");
  });

  it.each(["full", "blocked"])("still races the new ghost when storage is %s", (problem) => {
    const fail = () => {
      throw new Error(problem);
    };
    vi.stubGlobal("localStorage", { getItem: problem === "full" ? () => null : fail, setItem: fail });
    const session = newSession();
    drive(session, ONE_LAP);
    expect(lookAt(session).board.notice?.text).toBe("NEW BEST, BUT NOT SAVED");
    expect(lookAt(session).ghost).not.toBeNull();
    session.raceAgainst(ember);
    expect(lookAt(session).ghost).not.toBeNull();
  });
});

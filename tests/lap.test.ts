import { describe, expect, it } from "vitest";
import { NO_LAP, stepLap, type LapEvent, type LapState } from "@ghost-lap/simulation/lap";
import { startRace, stepRace } from "@ghost-lap/simulation/race";
import { buildTrack, type Gate, type Track } from "@ghost-lap/simulation/track";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import type { Point } from "@ghost-lap/simulation/types";
import { robotDrive } from "./testDriver";

const track = buildTrack(FIRST_TRACK);

/** Jumps over a list of gates, one step each, and collects the events. */
function crossGates(on: Track, gates: Gate[], backwards = false): LapEvent[] {
  const events: LapEvent[] = [];
  let lap: LapState = NO_LAP;
  for (const gate of gates) {
    const behind = { x: gate.x - gate.forwardX, y: gate.y - gate.forwardY };
    const ahead = { x: gate.x + gate.forwardX, y: gate.y + gate.forwardY };
    const result = backwards ? stepLap(lap, ahead, behind, on) : stepLap(lap, behind, ahead, on);
    lap = result.lap;
    if (result.event !== null) {
      events.push(result.event);
    }
  }
  return events;
}

function lastType(events: LapEvent[]): string | undefined {
  return events[events.length - 1]?.type;
}

describe("which laps count", () => {
  const { finishLine, checkpoints } = track;

  it("counts a lap with every checkpoint in order", () => {
    const events = crossGates(track, [finishLine, ...checkpoints, finishLine]);
    expect(events[0].type).toBe("started");
    expect(lastType(events)).toBe("finished");
  });

  it("does not count a lap if any single checkpoint is missed", () => {
    for (const missed of checkpoints) {
      const passed = checkpoints.filter((gate) => gate !== missed);
      const events = crossGates(track, [finishLine, ...passed, finishLine]);
      expect(lastType(events)).toBe("notCounted");
    }
  });

  it("does not count checkpoints in the wrong order", () => {
    const events = crossGates(track, [finishLine, ...[...checkpoints].reverse(), finishLine]);
    expect(lastType(events)).toBe("notCounted");
  });

  it("ignores every line that is crossed backwards", () => {
    expect(crossGates(track, [finishLine, ...checkpoints], true)).toEqual([]);
  });

  it("does not finish a complete lap by reversing over the line", () => {
    const lap: LapState = { running: true, steps: 100, startPart: 0, splits: checkpoints.map(() => 1) };
    const result = stepLap(lap, { x: 0, y: -1 }, { x: 0, y: 1 }, track);
    expect(result.event).toBeNull();
    expect(result.lap.splits).toHaveLength(checkpoints.length);
  });

  it("ignores a car that passes beside the line", () => {
    const x = finishLine.halfWidth + 1;
    expect(stepLap(NO_LAP, { x, y: 1 }, { x, y: -1 }, track).event).toBeNull();
  });
});

describe("lap time accuracy", () => {
  it("works out where inside a step each line was crossed", () => {
    // One checkpoint keeps the sum easy to do by hand.
    const small: Track = { ...track, checkpoints: [track.checkpoints[0]] };
    const gate = small.checkpoints[0];
    const places: [Point, Point][] = [
      [{ x: 0, y: 0.2 }, { x: 0, y: -0.6 }], // Starts 0.25 into step 0.
      [{ x: gate.x - gate.forwardX, y: gate.y - gate.forwardY }, { x: gate.x + gate.forwardX, y: gate.y + gate.forwardY }],
      ...Array.from({ length: 118 }, (): [Point, Point] => [{ x: 9, y: 9 }, { x: 9, y: 9 }]),
      [{ x: 0, y: 0.6 }, { x: 0, y: -0.2 }], // Ends 0.75 into step 120.
    ];

    let lap: LapState = NO_LAP;
    let event: LapEvent | null = null;
    for (const [from, to] of places) {
      ({ lap, event } = stepLap(lap, from, to, small));
    }
    // 120 + 0.75 - 0.25 = 120.5 steps, and 120.5 / 60 = 2.00833 seconds.
    // The checkpoint is 1 + 0.5 - 0.25 = 1.25 steps, which is 0.02083 seconds.
    expect(event).toEqual({ type: "finished", time: 2008, splits: [21] });
  });

  it("matches the exact time for a car at a steady speed", () => {
    // 13.7 m/s over lines that are 100 m apart takes 100 / 13.7 = 7.29927 seconds.
    const finish: Gate = { x: 0, y: 0, forwardX: 1, forwardY: 0, halfWidth: 5 };
    const small: Track = { ...track, finishLine: finish, checkpoints: [{ ...finish, x: 100 }] };
    let lap: LapState = NO_LAP;
    for (let i = 0; i < 600; i++) {
      const at = (step: number) => ({ x: -3.21 + (13.7 / 60) * step, y: 0 });
      lap = stepLap(lap, at(i), at(i + 1), small).lap;
    }
    expect(lap.splits).toEqual([7299]);
  });
});

describe("driving the real track", () => {
  const drive = robotDrive(track, 110);
  const finished = drive.events.filter((event) => event.type === "finished");

  it("can be finished in a sensible time", () => {
    expect(finished.length).toBeGreaterThan(1);
    expect(finished[0].time).toBeGreaterThan(30_000);
    expect(finished[0].time).toBeLessThan(50_000);
  });

  it("gives the same lap times for the same inputs", () => {
    const events: LapEvent[] = [];
    let race = startRace(track);
    for (const input of drive.inputs) {
      const result = stepRace(race, input, track);
      race = result.race;
      if (result.event !== null) {
        events.push(result.event);
      }
    }
    expect(events).toEqual(drive.events);
  });
});

import { describe, expect, it } from "vitest";
import { buildTrack, isOnRoad } from "@ghost-lap/simulation/track";
import { CANYON_TRACK } from "@ghost-lap/simulation/tracks/canyon";
import { DOCKS_TRACK } from "@ghost-lap/simulation/tracks/docks";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import { PINES_TRACK } from "@ghost-lap/simulation/tracks/pines";
import { robotDrive } from "./testDriver";

// Every track must follow the same rules. A new track only has to be added here.
describe.each([FIRST_TRACK, CANYON_TRACK, DOCKS_TRACK, PINES_TRACK])("track $id", (data) => {
  const track = buildTrack(data);
  const line = track.centreLine;

  it("starts on straight road, facing up, just before the line", () => {
    const nearStart = line.filter((point) => Math.abs(point.x) < 20 && Math.abs(point.y) < 24);
    expect(nearStart.length).toBeGreaterThan(5);
    for (const point of nearStart) {
      expect(point.x).toBeCloseTo(0);
    }
    expect(track.finishLine.forwardY).toBeCloseTo(-1);
    expect(track.startCar.y).toBeGreaterThan(track.finishLine.y);
  });

  it("keeps every gate away from other parts of the road", () => {
    for (const gate of [track.finishLine, ...track.checkpoints]) {
      for (const side of [-1, 1]) {
        const x = gate.x - gate.forwardY * gate.halfWidth * side;
        const y = gate.y + gate.forwardX * gate.halfWidth * side;
        expect(isOnRoad(track, { x, y })).toBe(false);
      }
    }
  });

  it("never comes too close to itself", () => {
    // Measure how far we have driven at every point.
    const driven = [0];
    for (let i = 1; i <= line.length; i++) {
      const to = line[i % line.length];
      driven.push(driven[i - 1] + Math.hypot(to.x - line[i - 1].x, to.y - line[i - 1].y));
    }
    const lapLength = driven[line.length];
    let closest = Infinity;
    for (let i = 0; i < line.length; i += 4) {
      for (let j = i + 1; j < line.length; j += 4) {
        const apart = Math.min(driven[j] - driven[i], lapLength - (driven[j] - driven[i]));
        if (apart > 60) {
          closest = Math.min(closest, Math.hypot(line[i].x - line[j].x, line[i].y - line[j].y));
        }
      }
    }
    expect(closest).toBeGreaterThan(track.roadWidth + 8);
  });

  it("can be finished in a sensible time", () => {
    const laps = robotDrive(track, 65).events.filter((event) => event.type === "finished");
    expect(laps.length).toBeGreaterThan(0);
    expect(laps[0].time).toBeGreaterThan(30_000);
    expect(laps[0].time).toBeLessThan(55_000);
  });
});

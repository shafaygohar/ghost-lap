import type { TrackData } from "../track.ts";

/** The first circuit. The car starts by driving up the screen, then goes round clockwise. */
export const FIRST_TRACK: TrackData = {
  id: "first-track",
  roadWidth: 12,
  startHeading: -Math.PI / 2,
  points: [
    // Long straight, going up. The first point is the start and finish line.
    { x: 0, y: 0 },
    { x: 0, y: -50 },
    { x: 0, y: -100 },
    // Tight right turn back on itself.
    { x: 2, y: -140 },
    { x: 14, y: -160 },
    { x: 34, y: -163 },
    { x: 50, y: -148 },
    // Flowing section: left, right, left.
    { x: 54, y: -122 },
    { x: 64, y: -98 },
    { x: 82, y: -78 },
    { x: 84, y: -54 },
    { x: 68, y: -34 },
    { x: 60, y: -10 },
    { x: 70, y: 12 },
    { x: 94, y: 18 },
    { x: 114, y: 4 },
    { x: 120, y: -24 },
    // Short straight into the hairpin.
    { x: 120, y: -70 },
    { x: 117, y: -120 },
    { x: 114, y: -154 },
    { x: 119, y: -172 },
    { x: 130, y: -179 },
    { x: 141, y: -172 },
    { x: 146, y: -154 },
    // Back straight.
    { x: 145, y: -120 },
    { x: 149, y: -70 },
    { x: 150, y: -10 },
    { x: 150, y: 40 },
    { x: 147, y: 90 },
    // Twisty section: right, left, then right onto the long straight.
    { x: 132, y: 118 },
    { x: 106, y: 120 },
    { x: 91, y: 100 },
    { x: 86, y: 74 },
    { x: 70, y: 58 },
    { x: 50, y: 64 },
    { x: 42, y: 88 },
    { x: 38, y: 114 },
    { x: 22, y: 130 },
    { x: 5, y: 122 },
    { x: 0, y: 98 },
    { x: 0, y: 60 },
    { x: 0, y: 30 },
  ],
  checkpoints: [5, 9, 13, 16, 21, 26, 30, 34, 37],
};

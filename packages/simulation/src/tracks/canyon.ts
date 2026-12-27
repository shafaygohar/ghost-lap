import type { TrackData } from "../track.ts";

/** A fast desert circuit with long sweeping corners. */
export const CANYON_TRACK: TrackData = {
  id: "copper-canyon",
  roadWidth: 13,
  startHeading: -Math.PI / 2,
  points: [
    // Long straight, going up. The first point is the start and finish line.
    { x: 0, y: 0 },
    { x: 0, y: -60 },
    { x: 0, y: -120 },
    // Fast right, then a wide sweep around the top.
    { x: 10, y: -170 },
    { x: 45, y: -205 },
    { x: 95, y: -212 },
    { x: 150, y: -224 },
    { x: 215, y: -244 },
    { x: 268, y: -236 },
    { x: 296, y: -200 },
    { x: 290, y: -155 },
    // Quick left and right on the way down.
    { x: 264, y: -118 },
    { x: 254, y: -78 },
    { x: 272, y: -38 },
    { x: 280, y: 5 },
    { x: 254, y: 42 },
    { x: 208, y: 50 },
    // Up into the canyon and around the big left.
    { x: 166, y: 26 },
    { x: 150, y: -22 },
    { x: 128, y: -66 },
    { x: 90, y: -88 },
    { x: 58, y: -68 },
    { x: 54, y: -24 },
    // Down and back onto the straight.
    { x: 62, y: 24 },
    { x: 62, y: 72 },
    { x: 58, y: 108 },
    { x: 34, y: 132 },
    { x: 8, y: 118 },
    { x: 0, y: 86 },
    { x: 0, y: 50 },
    { x: 0, y: 25 },
  ],
  checkpoints: [4, 7, 10, 13, 16, 19, 22, 25, 27],
  // Only on long straights.
  boostPads: [
    { at: 0.45, right: 3 },
    { at: 23.3, right: 2.8 },
  ],
  layout: 2,
};

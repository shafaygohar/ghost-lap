import type { TrackData } from "../track.ts";

/** A tight night circuit with square corners between the containers. */
export const DOCKS_TRACK: TrackData = {
  id: "neon-docks",
  roadWidth: 12,
  startHeading: -Math.PI / 2,
  points: [
    // Straight, going up. The first point is the start and finish line.
    { x: 0, y: 0 },
    { x: 0, y: -50 },
    { x: 0, y: -95 },
    // Square right, right and left.
    { x: 9, y: -118 },
    { x: 35, y: -126 },
    { x: 75, y: -126 },
    { x: 98, y: -116 },
    { x: 106, y: -90 },
    { x: 106, y: -62 },
    { x: 116, y: -39 },
    { x: 140, y: -32 },
    { x: 180, y: -32 },
    // Left, then the hairpin at the top.
    { x: 201, y: -41 },
    { x: 208, y: -65 },
    { x: 208, y: -115 },
    { x: 208, y: -172 },
    { x: 214, y: -194 },
    { x: 231, y: -202 },
    { x: 248, y: -194 },
    { x: 254, y: -172 },
    // Long run down the quay.
    { x: 254, y: -110 },
    { x: 254, y: -40 },
    { x: 254, y: 35 },
    { x: 254, y: 84 },
    // Right, then a big zigzag back to the start.
    { x: 246, y: 106 },
    { x: 222, y: 114 },
    { x: 196, y: 112 },
    { x: 176, y: 98 },
    { x: 169, y: 66 },
    { x: 156, y: 34 },
    { x: 136, y: 24 },
    { x: 116, y: 34 },
    { x: 105, y: 68 },
    { x: 96, y: 102 },
    { x: 74, y: 114 },
    { x: 40, y: 114 },
    { x: 13, y: 102 },
    { x: 0, y: 70 },
    { x: 0, y: 25 },
  ],
  checkpoints: [4, 7, 10, 14, 17, 22, 25, 30, 34],
  // Only on long straights.
  boostPads: [
    { at: 0.5, right: -2.8 },
    { at: 19.9, right: 2.8 },
    { at: 21.5, right: -2.8 },
  ],
  layout: 2,
};

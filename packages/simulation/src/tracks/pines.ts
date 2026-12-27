import type { TrackData } from "../track.ts";

/** A twisty night circuit through snowy woods. It turns left first. */
export const PINES_TRACK: TrackData = {
  id: "moonlit-pines",
  roadWidth: 12,
  startHeading: -Math.PI / 2,
  points: [
    // Straight, going up. The first point is the start and finish line.
    { x: 0, y: 0 },
    { x: 0, y: -50 },
    { x: 0, y: -100 },
    // Left, then left and right through the trees.
    { x: -8, y: -135 },
    { x: -35, y: -155 },
    { x: -70, y: -150 },
    { x: -90, y: -125 },
    { x: -97, y: -95 },
    { x: -117, y: -73 },
    { x: -145, y: -77 },
    { x: -160, y: -105 },
    { x: -168, y: -148 },
    // Round the far end.
    { x: -195, y: -185 },
    { x: -232, y: -196 },
    { x: -262, y: -172 },
    { x: -266, y: -125 },
    { x: -244, y: -86 },
    { x: -232, y: -48 },
    { x: -252, y: -14 },
    { x: -258, y: 24 },
    // Tight left, then up and over the hill.
    { x: -232, y: 52 },
    { x: -190, y: 48 },
    { x: -160, y: 18 },
    { x: -149, y: -14 },
    { x: -125, y: -30 },
    { x: -99, y: -15 },
    { x: -90, y: 18 },
    // Down around the frozen pond and back onto the straight.
    { x: -98, y: 52 },
    { x: -128, y: 72 },
    { x: -134, y: 102 },
    { x: -112, y: 126 },
    { x: -76, y: 130 },
    { x: -44, y: 120 },
    { x: -20, y: 98 },
    { x: 0, y: 62 },
    { x: 0, y: 25 },
  ],
  checkpoints: [4, 7, 10, 13, 16, 19, 22, 24, 27, 30, 32],
  // Only on long straights.
  boostPads: [
    { at: 0.5, right: 2.8 },
  ],
  layout: 2,
};

import { BOOST, STEPS_PER_SECOND } from "./config.ts";
import type { Gate, Track } from "./track.ts";
import type { Point } from "./types.ts";

/** A full boost, counted in steps like all time in the simulation. */
export const BOOST_STEPS = Math.round(BOOST.time * STEPS_PER_SECOND);
const FADE_STEPS = Math.round(BOOST.fadeTime * STEPS_PER_SECOND);

/** How strong the boost is: 1 at first, falling to 0 during the last steps. */
export function boostPower(stepsLeft: number): number {
  return Math.min(stepsLeft / FADE_STEPS, 1);
}

/** True if the car touches one of the boost pads. */
export function isOnBoostPad(track: Track, place: Point): boolean {
  return track.boostPads.some((pad) => touchesPad(pad, place));
}

function touchesPad(pad: Gate, place: Point): boolean {
  const x = place.x - pad.x;
  const y = place.y - pad.y;
  // Two dot products: how far along the pad, and how far to its side.
  const along = x * pad.forwardX + y * pad.forwardY;
  const sideways = y * pad.forwardX - x * pad.forwardY;
  return Math.abs(along) <= BOOST.padLength / 2 && Math.abs(sideways) <= pad.halfWidth + BOOST.padMargin;
}

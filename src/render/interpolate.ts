import type { CarState } from "@ghost-lap/simulation/types";

/**
 * Finds a value part of the way between two others.
 * An amount of 0 gives from, 1 gives to, and 0.5 gives the middle.
 */
export function lerp(from: number, to: number, amount: number): number {
  const distance = to - from;
  const walked = distance * amount;
  return from + walked;
}

/** Blends two car states, so the car looks smooth on any screen. */
export function interpolate(from: CarState, to: CarState, amount: number): CarState {
  return {
    x: lerp(from.x, to.x, amount),
    y: lerp(from.y, to.y, amount),
    vx: lerp(from.vx, to.vx, amount),
    vy: lerp(from.vy, to.vy, amount),
    heading: lerp(from.heading, to.heading, amount),
    grip: lerp(from.grip, to.grip, amount),
    boost: lerp(from.boost, to.boost, amount),
  };
}

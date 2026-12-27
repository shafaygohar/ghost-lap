import { DRIVING, type Driving } from "./config.ts";

/**
 * Turns the two steering keys into one number:
 * -1 means left, 0 means straight, 1 means right.
 */
export function steerDirection(left: boolean, right: boolean): number {
  if (left && right) {
    return 0; // Both keys cancel each other out.
  }

  if (left) {
    return -1;
  }
  if (right) {
    return 1;
  }

  return 0;
}

/**
 * How well the steering works at this speed, from 0 (not at all) to 1 (fully).
 * It is 0 when parked, 1 at fullSteeringSpeed, and a bit less at top speed.
 */
export function steeringStrength(speed: number, driving: Driving = DRIVING): number {
  const full = driving.fullSteeringSpeed;

  if (speed < full) {
    return speed / full;
  }

  // Fast part: 0 at fullSteeringSpeed, 1 at top speed. A boost does not make steering even weaker.
  const howFast = Math.min((speed - full) / (driving.topSpeed - full), 1);
  return 1 - driving.steeringLostAtTopSpeed * howFast;
}

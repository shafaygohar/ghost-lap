import { DRIVING, STEPS_PER_SECOND } from "../config";
import { clamp } from "./math";
import { cos, sin } from "./trig";
import type { CarInput, CarState } from "./types";

/** How much game time one step covers, in seconds. */
const STEP_TIME = 1 / STEPS_PER_SECOND;

/**
 * Moves the car forward in time by one step.
 * It never changes the old state. It returns a new one instead.
 */
export function step(state: CarState, input: CarInput): CarState {
  // Which way the car points, as an arrow of length 1.
  const forwardX = cos(state.heading);
  const forwardY = sin(state.heading);

  // How fast the car moves in that direction (a dot product).
  const oldSpeed = state.vx * forwardX + state.vy * forwardY;
  const speed = nextForwardSpeed(oldSpeed, input);

  const vx = forwardX * speed;
  const vy = forwardY * speed;

  return {
    x: state.x + vx * STEP_TIME,
    y: state.y + vy * STEP_TIME,
    vx,
    vy,
    heading: state.heading,
  };
}

/** Works out the new forward speed. A negative speed means reversing. */
function nextForwardSpeed(speed: number, input: CarInput): number {
  let newSpeed = speed;

  if (input.brake) {
    // Brake hard while rolling forwards, then reverse more gently.
    const strength = speed > 0 ? DRIVING.brakeStrength : DRIVING.reverseAcceleration;
    newSpeed -= strength * STEP_TIME;
  } else if (input.accelerate) {
    // While rolling backwards, the accelerator works as a brake first.
    const strength = speed < 0 ? DRIVING.brakeStrength : DRIVING.acceleration;
    newSpeed += strength * STEP_TIME;
  } else {
    newSpeed = coast(speed);
  }

  return clamp(newSpeed, -DRIVING.topReverseSpeed, DRIVING.topSpeed);
}

/** With no pedal pressed, the car slows down until it stops exactly at 0. */
function coast(speed: number): number {
  const change = DRIVING.coastSlowdown * STEP_TIME;
  if (speed > 0) {
    return Math.max(0, speed - change);
  }
  return Math.min(0, speed + change);
}

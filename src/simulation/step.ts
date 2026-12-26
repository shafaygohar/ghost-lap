import { DRIVING, STEP_TIME } from "../config";
import { clamp } from "./math";
import { steerDirection, steeringStrength } from "./steering";
import { cos, sin } from "./trig";
import type { CarInput, CarState } from "./types";

/**
 * Moves the car forward in time by one step.
 * It never changes the old state. It returns a new one instead.
 */
export function step(state: CarState, input: CarInput): CarState {
  // 1. Turn the car. The velocity still points the old way for now.
  const heading = nextHeading(state, input);

  // 2. Two arrows of length 1: where the car points, and its right side.
  const forwardX = cos(heading);
  const forwardY = sin(heading);
  const rightX = -forwardY;
  const rightY = forwardX;

  // 3. Split the velocity into a forward part and a sideways part.
  const oldForward = dot(state.vx, state.vy, forwardX, forwardY);
  const oldSideways = dot(state.vx, state.vy, rightX, rightY);

  // 4. The pedals change the forward part. Grip shrinks the sideways part.
  const forward = nextForwardSpeed(oldForward, input);
  const sideways = oldSideways * (1 - DRIVING.grip);

  // 5. Join the two parts again, then move the car.
  const vx = forwardX * forward + rightX * sideways;
  const vy = forwardY * forward + rightY * sideways;

  return {
    x: state.x + vx * STEP_TIME,
    y: state.y + vy * STEP_TIME,
    vx,
    vy,
    heading,
  };
}

/** Dot product: how much of arrow a points along arrow b (b has length 1). */
function dot(ax: number, ay: number, bx: number, by: number): number {
  return ax * bx + ay * by;
}

/** Works out the new direction of the car after steering. */
function nextHeading(state: CarState, input: CarInput): number {
  const speed = dot(state.vx, state.vy, cos(state.heading), sin(state.heading));
  const strength = steeringStrength(Math.abs(speed));
  // When reversing, the car turns the other way, like a real car.
  const reverse = speed < 0 ? -1 : 1;
  const turnSpeed = steerDirection(input.left, input.right) * strength * reverse * DRIVING.turnRate;
  return state.heading + turnSpeed * STEP_TIME;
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

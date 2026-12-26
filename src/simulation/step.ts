import { DRIVING, STEP_TIME } from "../config";
import { clamp, moveToward } from "./math";
import { steerDirection, steeringStrength } from "./steering";
import { cos, sin } from "./trig";
import type { CarInput, CarState, Surface } from "./types";

/**
 * Moves the car forward in time by one step.
 * It never changes the old state. It returns a new one instead.
 */
export function step(state: CarState, input: CarInput, surface: Surface = "road"): CarState {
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
  const forward = nextForwardSpeed(oldForward, input, surface);
  const grip = nextGrip(state.grip, input.handbrake, surface);
  const sideways = oldSideways * (1 - grip);

  // 5. Join the two parts again, then move the car.
  const vx = forwardX * forward + rightX * sideways;
  const vy = forwardY * forward + rightY * sideways;

  return {
    x: state.x + vx * STEP_TIME,
    y: state.y + vy * STEP_TIME,
    vx,
    vy,
    heading,
    grip,
  };
}

/** The handbrake and grass drop grip at once. Afterwards, grip returns bit by bit. */
function nextGrip(grip: number, handbrake: boolean, surface: Surface): number {
  if (handbrake) {
    return DRIVING.handbrakeGrip;
  }
  if (surface === "grass" && grip > DRIVING.grassGrip) {
    return DRIVING.grassGrip;
  }
  const normalGrip = surface === "grass" ? DRIVING.grassGrip : DRIVING.grip;
  return moveToward(grip, normalGrip, DRIVING.gripRecovery * STEP_TIME);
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
function nextForwardSpeed(speed: number, input: CarInput, surface: Surface): number {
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
    // With no pedal pressed, the car rolls to a stop.
    newSpeed = moveToward(speed, 0, DRIVING.coastSlowdown * STEP_TIME);
  }

  if (input.handbrake) {
    newSpeed = moveToward(newSpeed, 0, DRIVING.handbrakeDrag * STEP_TIME);
  }

  // Grass only slows a car that is too fast for it, so it can never stop the car.
  if (surface === "grass" && newSpeed > DRIVING.grassTopSpeed) {
    newSpeed = moveToward(newSpeed, DRIVING.grassTopSpeed, DRIVING.grassDrag * STEP_TIME);
  }

  return clamp(newSpeed, -DRIVING.topReverseSpeed, DRIVING.topSpeed);
}

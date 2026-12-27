import { DRIVING, START_HEADING } from "./config.ts";

/** A place in the world, in metres. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What the car is driving on. */
export type Surface = "road" | "grass";

/** Everything that describes the car at one moment. */
export interface CarState {
  /** Position in metres. x grows to the right, y grows DOWN, like the canvas. */
  readonly x: number;
  readonly y: number;
  /** Velocity in metres per second: how fast x and y are changing. */
  readonly vx: number;
  readonly vy: number;
  /** Direction the car points, in radians. 0 is right, and it grows clockwise. */
  readonly heading: number;
  /** How much of the sideways speed the tyres remove each step, right now. */
  readonly grip: number;
  /** Steps of boost that are left. 0 means no boost. */
  readonly boost: number;
}

/** What the player is asking the car to do. true means the key is held down. */
export interface CarInput {
  readonly accelerate: boolean;
  readonly brake: boolean;
  readonly left: boolean;
  readonly right: boolean;
  readonly handbrake: boolean;
}

export const START_STATE: CarState = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  heading: START_HEADING,
  grip: DRIVING.grip,
  boost: 0,
};

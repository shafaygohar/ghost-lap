import { CAR } from "../config";

/** Everything that describes the car at one moment. */
export interface CarState {
  /** Position in metres. x grows to the right, y grows DOWN, like the canvas. */
  readonly x: number;
  readonly y: number;
  /** Direction the car points, in radians. 0 is right, and it grows clockwise. */
  readonly heading: number;
}

export const START_STATE: CarState = { x: 0, y: 0, heading: CAR.startHeading };

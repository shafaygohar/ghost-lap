import { VIEW } from "../config";
import type { CarState } from "../simulation/types";
import { lerp } from "./interpolate";

/** A place in the world, in metres. */
export interface Point {
  x: number;
  y: number;
}

/**
 * How far ahead of the car the camera wants to look, in metres.
 * It is the distance the car will travel in the next VIEW.lookAheadTime seconds.
 */
export function lookAheadTarget(velocity: number): number {
  return velocity * VIEW.lookAheadTime;
}

/** Follows the car and looks slightly ahead of it. */
export class Camera {
  // How far the camera is from the car right now.
  private offsetX = 0;
  private offsetY = 0;

  /** Moves the camera and returns the point in the middle of the screen. */
  follow(car: CarState, frameTime: number): Point {
    // Move part of the way to the target each frame, so it glides.
    // The formula makes the glide equally fast on 60 Hz and 144 Hz screens.
    const amount = 1 - Math.exp(-VIEW.cameraSpeed * frameTime);
    this.offsetX = lerp(this.offsetX, lookAheadTarget(car.vx), amount);
    this.offsetY = lerp(this.offsetY, lookAheadTarget(car.vy), amount);

    return { x: car.x + this.offsetX, y: car.y + this.offsetY };
  }

  /** Puts the camera straight back on the car. */
  reset(): void {
    this.offsetX = 0;
    this.offsetY = 0;
  }
}

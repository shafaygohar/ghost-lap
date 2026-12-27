import { describe, expect, it } from "vitest";
import { START_STATE } from "@ghost-lap/simulation/types";
import { VIEW } from "../src/config";
import { Camera, lookAheadTarget } from "../src/render/camera";

describe("lookAheadTarget", () => {
  it("is 0 when the car is not moving", () => {
    expect(lookAheadTarget(0)).toBeCloseTo(0);
  });

  it("is the distance travelled during the look-ahead time", () => {
    expect(lookAheadTarget(40)).toBeCloseTo(40 * VIEW.lookAheadTime);
    expect(lookAheadTarget(-20)).toBeCloseTo(-20 * VIEW.lookAheadTime);
  });
});

describe("Camera", () => {
  const movingRight = { ...START_STATE, vx: 40 };

  /** Follows a moving car for half a second and returns the camera's x. */
  function followAt(framesPerSecond: number): number {
    const camera = new Camera();
    let x = 0;
    for (let i = 0; i < framesPerSecond / 2; i++) {
      x = camera.follow(movingRight, 1 / framesPerSecond).x;
    }
    return x;
  }

  it("moves the same on 60 Hz and 144 Hz screens", () => {
    expect(followAt(60)).toBeCloseTo(followAt(144));
  });

  it("glides instead of jumping, and goes back to the car on reset", () => {
    const camera = new Camera();
    const firstFrame = camera.follow(movingRight, 1 / 60).x;
    expect(firstFrame).toBeLessThan(2);

    camera.reset();
    expect(camera.follow(START_STATE, 1 / 60).x).toBeCloseTo(0);
  });
});

import { VIEW } from "../config";

/** Measures how many frames are drawn per second. */
export class FpsCounter {
  private frames = 0;
  private time = 0;
  private fps = 0;

  /**
   * Counts one frame and returns the latest FPS.
   * The number is an average that changes only every VIEW.fpsUpdateTime
   * seconds. Without that it would flicker too fast to read.
   */
  addFrame(frameTime: number): number {
    this.frames += 1;
    this.time += frameTime;

    if (this.time >= VIEW.fpsUpdateTime) {
      this.fps = this.frames / this.time;
      this.frames = 0;
      this.time = 0;
    }
    return this.fps;
  }
}

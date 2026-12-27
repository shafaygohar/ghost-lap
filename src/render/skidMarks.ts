import { cos, sin } from "@ghost-lap/simulation/trig";
import type { CarState, Point } from "@ghost-lap/simulation/types";
import { CAR, SKID } from "../config";
import type { ViewArea } from "./grid";
import { sidewaysSpeed } from "./hud";

const MARK_COLOUR = "rgba(16, 18, 26, 0.5)";

/** One short line left by one tyre. */
interface Mark {
  from: Point;
  to: Point;
}

/** Remembers and draws the newest skid marks. */
export class SkidMarks {
  private readonly marks: Mark[] = [];
  // Where the next mark goes. When the list is full, it overwrites the oldest one.
  private nextIndex = 0;
  // Where the mark being made right now began, or null if the car is not sliding.
  private slideStart: CarState | null = null;
  private slideSteps = 0;

  /** Call after every step. While the car slides, adds two marks every few steps. */
  addStep(before: CarState, after: CarState): void {
    if (Math.abs(sidewaysSpeed(after)) < SKID.minSidewaysSpeed) {
      this.slideStart = null;
      return;
    }
    if (this.slideStart === null) {
      this.slideStart = before;
      this.slideSteps = 0;
    }

    this.slideSteps += 1;
    if (this.slideSteps === SKID.stepsPerMark) {
      this.addMark(this.slideStart, after, -1);
      this.addMark(this.slideStart, after, 1);
      this.slideStart = after;
      this.slideSteps = 0;
    }
  }

  /** Forgets the slide in progress. Needed when the car jumps back to the start. */
  endSlide(): void {
    this.slideStart = null;
  }

  /** Draws the marks that are on screen, all in one go because that is fastest. */
  draw(ctx: CanvasRenderingContext2D, view: ViewArea): void {
    ctx.beginPath();
    for (const { from, to } of this.marks) {
      if (to.x > view.left && to.x < view.right && to.y > view.top && to.y < view.bottom) {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
      }
    }
    ctx.strokeStyle = MARK_COLOUR;
    ctx.lineWidth = SKID.width;
    ctx.stroke();
  }

  private addMark(before: CarState, after: CarState, side: number): void {
    this.marks[this.nextIndex] = { from: rearWheel(before, side), to: rearWheel(after, side) };
    this.nextIndex = (this.nextIndex + 1) % SKID.maxMarks;
  }
}

/** Position of a rear wheel. Side -1 is left and 1 is right. */
export function rearWheel(car: CarState, side: number): Point {
  const back = CAR.rearWheelBack;
  const out = CAR.rearWheelSide * side;
  return {
    x: car.x - cos(car.heading) * back - sin(car.heading) * out,
    y: car.y - sin(car.heading) * back + cos(car.heading) * out,
  };
}

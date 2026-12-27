import type { CarState } from "@ghost-lap/simulation/types";
import { GHOST, VIEW } from "../config";
import { CarPicture, type CarLook } from "./car";
import type { CarStyle } from "./carStyles";
import { makeCanvas } from "./paint";
import { PALETTE } from "./palette";

/** The ghost at one moment. */
export interface GhostView {
  car: CarState;
  look: CarLook;
}

/** Width and height of the hidden picture, in metres. A turned car with flames must fit. */
const SIZE = 14;

/**
 * Draws a see-through car. A car is a stack of many parts, and see-through parts would shine
 * through each other. So we paint the car on a hidden canvas first, and then draw that picture faintly.
 */
export class GhostCar {
  private readonly picture: CarPicture;
  private readonly hidden = makeCanvas(1, 1);

  constructor(style: CarStyle) {
    this.picture = new CarPicture(style);
  }

  draw(ctx: CanvasRenderingContext2D, { car, look }: GhostView): void {
    const { hidden } = this;
    const scale = VIEW.pixelsPerMetre * window.devicePixelRatio;
    // Setting the size also wipes the canvas clean.
    hidden.canvas.width = Math.ceil(SIZE * scale);
    hidden.canvas.height = Math.ceil(SIZE * scale);
    hidden.scale(scale, scale);
    hidden.translate(SIZE / 2 - car.x, SIZE / 2 - car.y);
    this.picture.draw(hidden, car, look);

    // "source-atop" paints only where the car already is.
    hidden.globalCompositeOperation = "source-atop";
    hidden.globalAlpha = GHOST.paleness;
    hidden.fillStyle = PALETTE.ghost;
    hidden.fillRect(car.x - SIZE / 2, car.y - SIZE / 2, SIZE, SIZE);

    ctx.save();
    ctx.globalAlpha = GHOST.strength;
    const pictureSize = hidden.canvas.width / scale;
    ctx.drawImage(hidden.canvas, car.x - SIZE / 2, car.y - SIZE / 2, pictureSize, pictureSize);
    ctx.restore();
  }
}

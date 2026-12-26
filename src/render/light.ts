import { NIGHT } from "../config";
import { makeCanvas } from "./paint";

/** A soft round light: strong in the middle, nothing at the edge. */
export function paintGlow(colour: string): HTMLCanvasElement {
  // Falling with the square of the distance looks more natural than a straight fade.
  return paintLight(colour, 96, 96, (x, y) => {
    const distance = Math.min(Math.hypot(x - 0.5, y - 0.5) * 2, 1);
    return (1 - distance) * (1 - distance);
  });
}

/** The light of both headlights: narrow at the car (left), wide and faint far away. */
export function paintBeam(colour: string): HTMLCanvasElement {
  return paintLight(colour, 190, 130, (x, y) => {
    const halfWidth = 0.07 + x * 0.4;
    const side = (y - 0.5) / halfWidth;
    const across = Math.max(1 - side * side, 0);
    const start = Math.min(x / 0.03, 1);
    return start * across * across * (1 - x) * (1 - x * 0.35);
  });
}

/** Draws a beam. The canvas must already be moved and turned with the car. */
export function drawBeam(ctx: CanvasRenderingContext2D, beam: HTMLCanvasElement): void {
  ctx.drawImage(beam, 1.9, -NIGHT.beamWidth / 2, NIGHT.beamLength, NIGHT.beamWidth);
}

/**
 * Paints a light pixel by pixel. The function gets x and y from 0 to 1,
 * and returns how bright that place is, also from 0 to 1.
 */
function paintLight(
  colour: string,
  width: number,
  height: number,
  brightness: (x: number, y: number) => number,
): HTMLCanvasElement {
  const ctx = makeCanvas(width, height);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, width, height);

  // Every pixel is 4 numbers: red, green, blue, and alpha (how solid it is).
  const image = ctx.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = (y * width + x) * 4 + 3;
      image.data[alpha] = 255 * brightness((x + 0.5) / width, (y + 0.5) / height);
    }
  }
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

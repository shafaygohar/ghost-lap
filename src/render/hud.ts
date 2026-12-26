import { cos, sin } from "../simulation/trig";
import type { CarState } from "../simulation/types";
import { toKmh } from "./units";

const TEXT_COLOUR = "#f2f2f2";
const PANEL_COLOUR = "rgba(0, 0, 0, 0.55)";

/** Total speed in m/s, whatever the direction. This is Pythagoras: the length of (vx, vy). */
export function totalSpeed(car: CarState): number {
  return Math.sqrt(car.vx * car.vx + car.vy * car.vy);
}

/** How fast the car slides to its right, in m/s. Negative means to its left. */
export function sidewaysSpeed(car: CarState): number {
  // The car's right side points along (-sin, cos), so this is a dot product.
  return car.vx * -sin(car.heading) + car.vy * cos(car.heading);
}

/** Draws the speed in the bottom right corner. */
export function drawSpeed(
  ctx: CanvasRenderingContext2D,
  car: CarState,
  screenWidth: number,
  screenHeight: number,
): void {
  ctx.fillStyle = TEXT_COLOUR;
  ctx.textAlign = "right";
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.fillText(toKmh(totalSpeed(car)).toFixed(0), screenWidth - 84, screenHeight - 28);
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText("km/h", screenWidth - 28, screenHeight - 28);
}

/** Draws the driving numbers in the top left corner. F1 shows and hides it. */
export function drawDebugPanel(ctx: CanvasRenderingContext2D, car: CarState, fps: number): void {
  const lines = [
    `Speed     ${totalSpeed(car).toFixed(1)} m/s`,
    `Sideways  ${sidewaysSpeed(car).toFixed(1)} m/s`,
    `Grip      ${car.grip.toFixed(2)}`,
    `FPS       ${fps.toFixed(0)}`,
  ];

  ctx.fillStyle = PANEL_COLOUR;
  ctx.fillRect(16, 16, 220, 112);

  ctx.fillStyle = TEXT_COLOUR;
  ctx.textAlign = "left";
  ctx.font = "16px monospace";
  lines.forEach((line, index) => {
    ctx.fillText(line, 28, 42 + index * 24);
  });
}

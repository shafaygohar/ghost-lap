import { formatTime, type LapBoard } from "../game/lapBoard";
import { cos, sin } from "../simulation/trig";
import type { CarState } from "../simulation/types";
import { toKmh } from "./units";

const TEXT_COLOUR = "#f2f2f2";
const PANEL_COLOUR = "rgba(0, 0, 0, 0.55)";
const GOOD_COLOUR = "#4ade80";
const BAD_COLOUR = "#ff6b6b";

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

/** Draws the lap times at the top, and the newest message below them. */
export function drawLapTimes(
  ctx: CanvasRenderingContext2D,
  board: LapBoard,
  currentTime: number,
  screenWidth: number,
): void {
  const middle = screenWidth / 2;
  const columns = [
    { label: "LAST", time: board.last, x: middle - 110 },
    { label: "LAP", time: currentTime, x: middle },
    { label: "BEST", time: board.best?.time ?? null, x: middle + 110 },
  ];

  ctx.fillStyle = PANEL_COLOUR;
  ctx.fillRect(middle - 165, 16, 330, 60);

  ctx.textAlign = "center";
  ctx.fillStyle = TEXT_COLOUR;
  for (const { label, time, x } of columns) {
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(label, x, 36);
    ctx.font = "bold 18px monospace";
    ctx.fillText(time === null ? "-:--.---" : formatTime(time), x, 60);
  }

  if (board.notice !== null) {
    ctx.font = "bold 32px system-ui, sans-serif";
    // Paint a wide panel behind the message, so it is readable on any ground.
    const width = ctx.measureText(board.notice.text).width + 32;
    ctx.fillStyle = PANEL_COLOUR;
    ctx.fillRect(middle - width / 2, 84, width, 48);
    ctx.fillStyle = board.notice.mood === "good" ? GOOD_COLOUR : BAD_COLOUR;
    ctx.fillText(board.notice.text, middle, 119);
  }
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

import { cos, sin } from "@ghost-lap/simulation/trig";
import type { CarState } from "@ghost-lap/simulation/types";
import { formatGap, formatTime, type LapBoard, type Notice } from "../game/lapBoard";
import { FONT, PALETTE } from "./palette";
import { toKmh } from "./units";

/** Total speed in m/s, whatever the direction. This is Pythagoras: the length of (vx, vy). */
export function totalSpeed(car: CarState): number {
  return Math.sqrt(car.vx * car.vx + car.vy * car.vy);
}

/** How fast the car slides to its right, in m/s. Negative means to its left. */
export function sidewaysSpeed(car: CarState): number {
  // The car's right side points along (-sin, cos), so this is a dot product.
  return car.vx * -sin(car.heading) + car.vy * cos(car.heading);
}

/** Draws the speed in the bottom right corner, with a bar that fills up to top speed. */
export function drawSpeed(
  ctx: CanvasRenderingContext2D,
  car: CarState,
  topSpeed: number,
  screenWidth: number,
  screenHeight: number,
): void {
  const right = screenWidth - 28;
  const bottom = screenHeight - 28;
  const barWidth = 190;
  fillPanel(ctx, right - barWidth - 18, bottom - 84, barWidth + 36, 102);

  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(toKmh(totalSpeed(car)).toFixed(0), right - 56, bottom - 22);
  ctx.font = `18px ${FONT}`;
  ctx.fillText("km/h", right, bottom - 22);

  const part = Math.min(totalSpeed(car) / topSpeed, 1);
  ctx.fillStyle = "rgba(247, 234, 208, 0.2)";
  ctx.fillRect(right - barWidth, bottom - 8, barWidth, 8);
  ctx.fillStyle = car.boost > 0 ? PALETTE.boost : PALETTE.car;
  ctx.fillRect(right - barWidth, bottom - 8, barWidth * part, 8);
}

/** Draws the lap times at the top. */
export function drawLapTimes(
  ctx: CanvasRenderingContext2D,
  board: LapBoard,
  currentTime: number,
  screenWidth: number,
): void {
  const middle = screenWidth / 2;
  fillPanel(ctx, middle - 172, 0, 344, 72);

  // The lap being driven is the big one. The other two are for comparing.
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText(formatTime(currentTime), middle, 48);
  drawSmallTime(ctx, "Last", board.last, middle - 124);
  drawSmallTime(ctx, "Best", board.best?.time ?? null, middle + 124);
}

/** Draws the newest message as a bright sign with dark letters, so it is seen at a glance. */
export function drawNotice(ctx: CanvasRenderingContext2D, notice: Notice, screenWidth: number, top: number): void {
  const middle = screenWidth / 2;
  ctx.textAlign = "center";
  ctx.font = `bold 34px ${FONT}`;
  const width = ctx.measureText(notice.text).width + 40;
  ctx.fillStyle = notice.mood === "good" ? PALETTE.good : PALETTE.bad;
  ctx.beginPath();
  ctx.roundRect(middle - width / 2, top, width, 50, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.dark;
  ctx.fillText(notice.text, middle, top + 37);
}

/** Draws how far the player is behind the ghost: green if ahead, red if behind. */
export function drawGap(ctx: CanvasRenderingContext2D, gap: number, screenWidth: number): void {
  const middle = screenWidth / 2;
  fillPanel(ctx, middle - 66, 80, 132, 44);
  ctx.textAlign = "center";
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = gap <= 0 ? PALETTE.good : PALETTE.bad;
  ctx.fillText(formatGap(gap, 2), middle, 113);
}

function drawSmallTime(ctx: CanvasRenderingContext2D, label: string, time: number | null, x: number): void {
  ctx.globalAlpha = 0.7;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(label, x, 26);
  ctx.globalAlpha = 1;
  ctx.font = `18px ${FONT}`;
  ctx.fillText(time === null ? "none yet" : formatTime(time), x, 48);
}

/** Draws the dark sign behind numbers. At the very top, its upper corners are square. */
export function fillPanel(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, y === 0 ? [0, 0, 10, 10] : 10);
  ctx.fill();
}

/** Draws the driving numbers in the bottom left corner. F1 shows and hides it. */
export function drawDebugPanel(
  ctx: CanvasRenderingContext2D,
  car: CarState,
  fps: number,
  screenHeight: number,
): void {
  const lines = [
    ["Speed", `${totalSpeed(car).toFixed(1)} m/s`],
    ["Sideways", `${sidewaysSpeed(car).toFixed(1)} m/s`],
    ["Grip", car.grip.toFixed(2)],
    ["FPS", fps.toFixed(0)],
  ];

  const top = screenHeight - 130;
  fillPanel(ctx, 16, top, 200, 114);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `16px ${FONT}`;
  lines.forEach(([label, value], index) => {
    const y = top + 28 + index * 24;
    ctx.textAlign = "left";
    ctx.fillText(label, 32, y);
    ctx.textAlign = "right";
    ctx.fillText(value, 200, y);
  });
}

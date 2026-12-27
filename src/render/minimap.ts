import type { Track } from "@ghost-lap/simulation/track";
import type { Point } from "@ghost-lap/simulation/types";
import { SCREEN } from "../config";
import { drawDisc } from "./checkpoints";
import { fillPanel } from "./hud";
import { PALETTE } from "./palette";

const MARGIN = 28;
const PADDING = 18;

/** The whole road as one simple shape. The minimap is tiny, so every 4th point is enough. */
export function buildMinimapRoad(track: Track): Path2D {
  const road = new Path2D();
  for (let i = 0; i < track.centreLine.length; i += 4) {
    road.lineTo(track.centreLine[i].x, track.centreLine[i].y);
  }
  road.closePath();
  return road;
}

/** Draws the whole track, small, in the top right corner. */
export function drawMinimap(
  ctx: CanvasRenderingContext2D,
  track: Track,
  road: Path2D,
  car: Point,
  ghost: Point | null,
  nextCheckpoint: number,
  screenWidth: number,
): void {
  const xs = track.centreLine.map((point) => point.x);
  const ys = track.centreLine.map((point) => point.y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const scale = SCREEN.minimapSize / Math.max(right - left, bottom - top);

  const width = (right - left) * scale + PADDING * 2;
  const height = (bottom - top) * scale + PADDING * 2;
  fillPanel(ctx, screenWidth - MARGIN + PADDING - width, MARGIN - PADDING, width, height);

  ctx.save();
  // After this we can draw in metres, and it appears small in the corner.
  ctx.translate(screenWidth - MARGIN - (right - left) * scale, MARGIN);
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);

  ctx.lineJoin = "round";
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 4 / scale;
  ctx.stroke(road);

  // A short line across the road. (-forwardY, forwardX) points to the right side of the road.
  const { x, y, forwardX, forwardY } = track.finishLine;
  const reach = 5 / scale;
  ctx.strokeStyle = PALETTE.kerbRed;
  ctx.lineWidth = 3 / scale;
  ctx.beginPath();
  ctx.moveTo(x + forwardY * reach, y - forwardX * reach);
  ctx.lineTo(x - forwardY * reach, y + forwardX * reach);
  ctx.stroke();

  // After the last checkpoint only the finish line is left, so there is no dot.
  if (nextCheckpoint < track.checkpoints.length) {
    const { x, y } = track.checkpoints[nextCheckpoint];
    drawDisc(ctx, x, y, 7 / scale, PALETTE.dark);
    drawDisc(ctx, x, y, 5 / scale, PALETTE.nextCheckpoint);
  }
  if (ghost !== null) {
    drawDisc(ctx, ghost.x, ghost.y, 7 / scale, PALETTE.dark);
    drawDisc(ctx, ghost.x, ghost.y, 5 / scale, PALETTE.ghost);
  }
  drawDisc(ctx, car.x, car.y, 8 / scale, PALETTE.dark);
  drawDisc(ctx, car.x, car.y, 6 / scale, PALETTE.car);
  ctx.restore();
}

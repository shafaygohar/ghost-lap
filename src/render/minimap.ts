import { SCREEN } from "../config";
import type { Track } from "../simulation/track";
import type { Point } from "../simulation/types";
import { NEXT_COLOUR } from "./checkpoints";

const ROAD_COLOUR = "rgba(255, 255, 255, 0.75)";
const FINISH_COLOUR = "#15171a";
const CAR_COLOUR = "#ff6b35";
const MARGIN = 24;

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
  nextCheckpoint: number,
  screenWidth: number,
): void {
  const xs = track.centreLine.map((point) => point.x);
  const ys = track.centreLine.map((point) => point.y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const scale = SCREEN.minimapSize / Math.max(right - left, Math.max(...ys) - top);

  ctx.save();
  // After this we can draw in metres, and it appears small in the corner.
  ctx.translate(screenWidth - MARGIN - (right - left) * scale, MARGIN);
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);

  ctx.strokeStyle = ROAD_COLOUR;
  ctx.lineWidth = 5 / scale;
  ctx.stroke(road);

  // A short line across the road. (-forwardY, forwardX) points to the right side of the road.
  const { x, y, forwardX, forwardY } = track.finishLine;
  const reach = 5 / scale;
  ctx.strokeStyle = FINISH_COLOUR;
  ctx.lineWidth = 3 / scale;
  ctx.beginPath();
  ctx.moveTo(x + forwardY * reach, y - forwardX * reach);
  ctx.lineTo(x - forwardY * reach, y + forwardX * reach);
  ctx.stroke();

  // After the last checkpoint only the finish line is left, so there is no dot.
  if (nextCheckpoint < track.checkpoints.length) {
    drawDot(ctx, track.checkpoints[nextCheckpoint], 4 / scale, NEXT_COLOUR);
  }
  drawDot(ctx, car, 5 / scale, CAR_COLOUR);
  ctx.restore();
}

function drawDot(ctx: CanvasRenderingContext2D, place: Point, radius: number, colour: string): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(place.x, place.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

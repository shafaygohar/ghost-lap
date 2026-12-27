import { TRACK } from "@ghost-lap/simulation/config";
import type { Gate, Track } from "@ghost-lap/simulation/track";
import type { Point } from "@ghost-lap/simulation/types";
import { ROAD, WORLD } from "../config";
import type { ViewArea } from "./grid";
import { makeSpeckles } from "./paint";
import { PALETTE } from "./palette";
import type { Theme } from "./themes";

/** One short piece of the road. Path2D is a saved drawing, so we build it only once. */
export interface RoadPiece {
  middle: Point;
  road: Path2D;
  /** The tight parts, which have a run-off area beside them, such as sand. */
  corner: Path2D;
  /** Kerb blocks along both edges, only in tight corners. */
  colourKerbs: Path2D;
  whiteKerbs: Path2D;
}

/** Cuts the road into pieces, so that each road picture needs only the ones near it. */
export function buildRoadPieces(track: Track): RoadPiece[] {
  const line = track.centreLine;
  const nearby = TRACK.smoothness / 2;
  const pieces: RoadPiece[] = [];
  let travelled = 0;

  for (let start = 0; start < line.length; start += TRACK.smoothness) {
    const piece: RoadPiece = {
      middle: line[start + nearby],
      road: new Path2D(),
      corner: new Path2D(),
      colourKerbs: new Path2D(),
      whiteKerbs: new Path2D(),
    };

    for (let i = start; i < start + TRACK.smoothness; i++) {
      const next = line[(i + 1) % line.length];
      piece.road.lineTo(line[i].x, line[i].y);

      // Compare with points a little further back and forward, so tiny bends do not matter.
      const before = line[(i + line.length - nearby) % line.length];
      const after = line[(i + nearby) % line.length];
      if (cornerRadius(before, line[i], after) < ROAD.kerbRadius) {
        piece.corner.moveTo(line[i].x, line[i].y);
        piece.corner.lineTo(next.x, next.y);
        // The colour changes every kerbBlock metres.
        const isColour = Math.floor(travelled / ROAD.kerbBlock) % 2 === 0;
        const nextButOne = line[(i + 2) % line.length];
        addKerbs(isColour ? piece.colourKerbs : piece.whiteKerbs, line[i], next, nextButOne, track.roadWidth);
      }
      travelled += Math.hypot(next.x - line[i].x, next.y - line[i].y);
    }

    // Reach slightly into the next piece, so no gap shows between them.
    for (const extra of [0, 1]) {
      const point = line[(start + TRACK.smoothness + extra) % line.length];
      piece.road.lineTo(point.x, point.y);
    }
    pieces.push(piece);
  }
  return pieces;
}

/** Adds one four-sided block to each edge of the road, between a and b. */
function addKerbs(path: Path2D, a: Point, b: Point, c: Point, roadWidth: number): void {
  const outer = roadWidth / 2;
  const inner = outer - ROAD.kerbWidth;
  for (const side of [-1, 1]) {
    // Each block ends at the angle where the next one starts, so there are no gaps.
    const corners = [
      beside(a, a, b, outer * side),
      beside(b, b, c, outer * side),
      beside(b, b, c, inner * side),
      beside(a, a, b, inner * side),
    ];
    path.moveTo(corners[0].x, corners[0].y);
    for (const corner of corners.slice(1)) {
      path.lineTo(corner.x, corner.y);
    }
    path.closePath();
  }
}

/** A place some metres to the side of a point, on a road that runs from one point to another. */
function beside(point: Point, from: Point, to: Point, metres: number): Point {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const length = Math.hypot(x, y);
  return { x: point.x - (y / length) * metres, y: point.y + (x / length) * metres };
}

/** Radius of the circle through three points. A straight line gives Infinity. */
function cornerRadius(a: Point, b: Point, c: Point): number {
  const ab = Math.hypot(b.x - a.x, b.y - a.y);
  const bc = Math.hypot(c.x - b.x, c.y - b.y);
  const ca = Math.hypot(a.x - c.x, a.y - c.y);
  const doubleArea = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return (ab * bc * ca) / (2 * doubleArea);
}

/** Fine grains on the asphalt. */
export function makeAsphalt(ctx: CanvasRenderingContext2D): CanvasPattern {
  return makeSpeckles(ctx, ["rgba(255, 240, 215, 0.10)", "rgba(10, 14, 24, 0.16)"], 9000, 1.5);
}

/** Draws the road as many lines on top of each other, from the widest to the narrowest. */
export function drawRoad(
  ctx: CanvasRenderingContext2D,
  track: Track,
  pieces: RoadPiece[],
  view: ViewArea,
  theme: Theme,
  grains: CanvasPattern,
): void {
  const margin = ROAD.pieceReach;
  const visible = pieces.filter(
    ({ middle }) =>
      middle.x > view.left - margin &&
      middle.x < view.right + margin &&
      middle.y > view.top - margin &&
      middle.y < view.bottom + margin,
  );

  // Finish one layer on every piece before starting the next layer.
  const width = track.roadWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [extraWidth, colour] of [
    [WORLD.sandWidth * 2 + 0.9, theme.runOffEdge],
    [WORLD.sandWidth * 2, theme.runOff],
  ] as const) {
    visible.forEach((piece) => drawLine(ctx, piece.corner, width + extraWidth, colour));
  }

  ctx.lineCap = "butt";
  const layers: [number, string | CanvasPattern][] = [
    [width + 1.2, theme.runOffEdge],
    [width, PALETTE.cream],
    [width - 2 * ROAD.edgeWidth, theme.asphalt],
    // The middle is darker, because most tyres drive there.
    [width * 0.55, theme.asphaltWorn],
    [width - 2 * ROAD.edgeWidth, grains],
  ];
  for (const [layerWidth, colour] of layers) {
    visible.forEach((piece) => drawLine(ctx, piece.road, layerWidth, colour));
  }

  for (const piece of visible) {
    ctx.fillStyle = theme.kerb;
    ctx.fill(piece.colourKerbs);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill(piece.whiteKerbs);
  }

  drawStartBox(ctx, track);
  drawFinishLine(ctx, track.finishLine, track.roadWidth);
}

function drawLine(ctx: CanvasRenderingContext2D, path: Path2D, width: number, colour: string | CanvasPattern): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

/** Draws the painted box where the car waits before the start. */
function drawStartBox(ctx: CanvasRenderingContext2D, track: Track): void {
  const { x, y, heading } = track.startCar;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 0.22;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(-1, -1.7);
  ctx.lineTo(2.8, -1.7);
  ctx.lineTo(2.8, 1.7);
  ctx.lineTo(-1, 1.7);
  ctx.stroke();
  ctx.restore();
}

/** Draws two rows of black and white squares across the road. */
function drawFinishLine(ctx: CanvasRenderingContext2D, gate: Gate, roadWidth: number): void {
  ctx.save();
  // From here x points along the road and y points across it.
  ctx.transform(gate.forwardX, gate.forwardY, -gate.forwardY, gate.forwardX, gate.x, gate.y);
  for (let row = 0; row < 2; row++) {
    for (let square = 0; square < roadWidth; square++) {
      ctx.fillStyle = (row + square) % 2 === 0 ? PALETTE.cream : PALETTE.dark;
      ctx.fillRect(row - 1, square - roadWidth / 2, 1, 1);
    }
  }
  ctx.restore();
}

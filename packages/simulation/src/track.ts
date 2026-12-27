import { BOOST, DRIVING, TRACK } from "./config.ts";
import { cos, sin } from "./trig.ts";
import type { CarState, Point } from "./types.ts";

/** A track as plain data. A new track only needs another one of these. */
export interface TrackData {
  /** Used as the name of the saved best lap. */
  id: string;
  roadWidth: number;
  /** Direction of the road at the first point, in radians. 0 is right. */
  startHeading: number;
  /** Middle of the road, in driving order. The last point joins the first. */
  points: Point[];
  /** Which points have a checkpoint, in driving order. Point 0 is the finish line. */
  checkpoints: number[];
  /** Boost pads. A track without this has none. */
  boostPads?: PadPlace[];
  /** Raise this by 1 after changing the track, so unfair old best laps are ignored. Starts at 1. */
  layout?: number;
}

/** Where a boost pad lies. */
export interface PadPlace {
  /** Place along the track, counted in points. 1.5 is halfway between points 1 and 2. */
  at: number;
  /** Metres to the right of the middle of the road. Negative is left. */
  right: number;
}

/** An invisible line across the road. */
export interface Gate extends Point {
  /** Arrow of length 1 that shows the driving direction. */
  forwardX: number;
  forwardY: number;
  /** How far the line reaches to each side of its middle. */
  halfWidth: number;
}

/** A track that is ready to drive on. */
export interface Track {
  id: string;
  roadWidth: number;
  /** Many points close together, so the road looks and feels curved. */
  centreLine: Point[];
  finishLine: Gate;
  checkpoints: Gate[];
  /** The middle of each boost pad, with its direction. */
  boostPads: Gate[];
  layout: number;
  /** Where the car waits before the start line. */
  startCar: CarState;
}

/** Turns track data into a track. Runs once, when the game starts. */
export function buildTrack(data: TrackData): Track {
  const centreLine = smoothLoop(data.points);
  const halfWidth = data.roadWidth / 2 + TRACK.gateMargin;
  // Each data point became TRACK.smoothness points, so point 3 is now at 3 * smoothness.
  const gateAt = (point: number) => makeGate(centreLine, point * TRACK.smoothness, halfWidth);
  const finishLine = gateAt(0);

  return {
    id: data.id,
    roadWidth: data.roadWidth,
    centreLine,
    finishLine,
    checkpoints: data.checkpoints.map(gateAt),
    boostPads: (data.boostPads ?? []).map((place) => makePad(centreLine, place)),
    layout: data.layout ?? 1,
    startCar: {
      x: finishLine.x - cos(data.startHeading) * TRACK.startDistance,
      y: finishLine.y - sin(data.startHeading) * TRACK.startDistance,
      vx: 0,
      vy: 0,
      heading: data.startHeading,
      grip: DRIVING.grip,
      boost: 0,
    },
  };
}

/** True if this place is on the road, false if it is on the grass. */
export function isOnRoad(track: Track, place: Point): boolean {
  const halfRoad = track.roadWidth / 2;
  const line = track.centreLine;

  // Is any piece of the centre line close enough?
  for (let i = 0; i < line.length; i++) {
    const next = line[(i + 1) % line.length];
    if (distanceSquared(place, line[i], next) <= halfRoad * halfRoad) {
      return true;
    }
  }
  return false;
}

/**
 * Squared distance from a place to the line between a and b.
 * We compare squared distances, because that avoids a slow square root.
 */
function distanceSquared(place: Point, a: Point, b: Point): number {
  const lineX = b.x - a.x;
  const lineY = b.y - a.y;

  // Closest spot on the line: 0 is at a, 1 is at b.
  const along = ((place.x - a.x) * lineX + (place.y - a.y) * lineY) / (lineX * lineX + lineY * lineY);
  const amount = Math.min(Math.max(along, 0), 1);

  const gapX = place.x - (a.x + lineX * amount);
  const gapY = place.y - (a.y + lineY * amount);
  return gapX * gapX + gapY * gapY;
}

/** Adds extra points between the given ones, so the loop has no sharp bends. */
function smoothLoop(points: Point[]): Point[] {
  const count = points.length;
  const result: Point[] = [];

  for (let i = 0; i < count; i++) {
    // Each curve goes from b to c. The neighbours a and d decide how it bends.
    // % makes the list wrap round, so the last point is next to the first.
    const a = points[(i + count - 1) % count];
    const b = points[i];
    const c = points[(i + 1) % count];
    const d = points[(i + 2) % count];
    for (let j = 0; j < TRACK.smoothness; j++) {
      const t = j / TRACK.smoothness;
      result.push({ x: curve(a.x, b.x, c.x, d.x, t), y: curve(a.y, b.y, c.y, d.y, t) });
    }
  }
  return result;
}

/** Catmull-Rom curve: a well-known formula that goes smoothly from b (t = 0) to c (t = 1). */
function curve(a: number, b: number, c: number, d: number, t: number): number {
  return (
    b +
    0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))
  );
}

/** Puts a gate across the road at one point of the centre line. */
function makeGate(line: Point[], index: number, halfWidth: number): Gate {
  const before = line[(index + line.length - 1) % line.length];
  const after = line[(index + 1) % line.length];
  const x = after.x - before.x;
  const y = after.y - before.y;
  const length = Math.sqrt(x * x + y * y);

  return { ...line[index], forwardX: x / length, forwardY: y / length, halfWidth };
}

/** Makes a boost pad: like a gate, but moved to one side of the road. */
function makePad(line: Point[], { at, right }: PadPlace): Gate {
  const gate = makeGate(line, Math.round(at * TRACK.smoothness), BOOST.padWidth / 2);
  // (-forwardY, forwardX) points to the right side of the road.
  return { ...gate, x: gate.x - gate.forwardY * right, y: gate.y + gate.forwardX * right };
}

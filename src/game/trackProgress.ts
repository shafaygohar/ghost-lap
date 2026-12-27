import { clamp } from "@ghost-lap/simulation/math";
import type { Track } from "@ghost-lap/simulation/track";
import type { Point } from "@ghost-lap/simulation/types";
import { GHOST } from "../config";

/**
 * Measures how far along the track a car is, counted in points of the centre line:
 * 0 is the start line, 12.5 is halfway between points 12 and 13.
 * It searches only near the last place, so it cannot jump to another road that passes close by.
 */
export class TrackProgress {
  private readonly line: readonly Point[];
  private piece = 0;

  constructor(track: Track) {
    this.line = track.centreLine;
  }

  /** Call this when the car crosses the start line. */
  goToStart(): void {
    this.piece = 0;
  }

  /** Call this when the car passes a checkpoint. It corrects the place after a shortcut over the grass. */
  goTo(gate: Point): void {
    this.piece = this.line.findIndex((point) => point.x === gate.x && point.y === gate.y);
  }

  /** Finds the closest place on the centre line. */
  update(place: Point): number {
    const { line } = this;
    const first = Math.max(this.piece - GHOST.searchPieces, 0);
    const last = Math.min(this.piece + GHOST.searchPieces, line.length - 1);
    let shortest = Infinity;
    let progress = 0;

    for (let i = first; i <= last; i++) {
      const from = line[i];
      const to = line[(i + 1) % line.length];
      const lineX = to.x - from.x;
      const lineY = to.y - from.y;
      // Closest spot on this piece: 0 is at its start, 1 is at its end.
      const along = ((place.x - from.x) * lineX + (place.y - from.y) * lineY) / (lineX * lineX + lineY * lineY);
      const part = clamp(along, 0, 1);
      const gapX = place.x - (from.x + lineX * part);
      const gapY = place.y - (from.y + lineY * part);
      const distance = gapX * gapX + gapY * gapY;
      if (distance < shortest) {
        shortest = distance;
        progress = i + part;
        this.piece = i;
      }
    }
    return progress;
  }
}

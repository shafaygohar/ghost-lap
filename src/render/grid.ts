import { VIEW } from "../config";

const GRID_COLOUR = "rgba(255, 255, 255, 0.09)";

/** The part of the world that is visible on screen, in metres. */
export interface ViewArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Finds the first grid line at or after the edge of the screen.
 * Grid lines sit at multiples of the spacing: ... -20, -10, 0, 10, 20 ...
 *
 * Example: if the edge is at 23 and the spacing is 10, the answer is 30.
 */
export function firstGridLine(edge: number, spacing: number): number {
  const howMany = edge / spacing;
  const lineNumber = Math.ceil(howMany);
  return lineNumber * spacing;
}

/** Draws only the lines that are on screen, so the surface can be endless. */
export function drawGrid(ctx: CanvasRenderingContext2D, view: ViewArea): void {
  const spacing = VIEW.gridSpacing;

  ctx.beginPath();
  for (let x = firstGridLine(view.left, spacing); x <= view.right; x += spacing) {
    ctx.moveTo(x, view.top);
    ctx.lineTo(x, view.bottom);
  }
  for (let y = firstGridLine(view.top, spacing); y <= view.bottom; y += spacing) {
    ctx.moveTo(view.left, y);
    ctx.lineTo(view.right, y);
  }
  ctx.strokeStyle = GRID_COLOUR;
  ctx.lineWidth = VIEW.gridLineWidth;
  ctx.stroke();
}

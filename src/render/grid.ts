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

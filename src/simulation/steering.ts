/**
 * Turns the two steering keys into one number:
 * -1 means left, 0 means straight, 1 means right.
 */
export function steerDirection(left: boolean, right: boolean): number {
  if (left && right) {
    return 0; // Both keys cancel each other out.
  }

  if (left) {
    return -1;
  }
  if (right) {
    return 1;
  }

  return 0;
}

/**
 * Keeps a value between min and max.
 * Examples with min 0 and max 40: 55 becomes 40, -5 becomes 0, 20 stays 20.
 */
export function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }

  if (value > max) {
    return max;
  }

  return value;
}

/**
 * Moves a value towards a target, but by at most maxChange. Never overshoots.
 * Examples with target 10 and maxChange 3: 4 becomes 7, 9 becomes 10.
 */
export function moveToward(current: number, target: number, maxChange: number): number {
  if (current < target) {
    return Math.min(current + maxChange, target);
  }

  if (current > target) {
    return Math.max(current - maxChange, target);
  }

  return current;
}

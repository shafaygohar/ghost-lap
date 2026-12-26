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

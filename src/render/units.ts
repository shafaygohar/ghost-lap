/**
 * Converts a speed from metres per second to kilometres per hour.
 * 3600 seconds in an hour / 1000 metres in a kilometre = 3.6
 */
export function toKmh(metresPerSecond: number): number {
  return metresPerSecond * 3.6;
}

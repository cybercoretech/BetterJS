/**
 * Keeps `value` within `[min, max]`.
 *
 * @example
 * clamp(12, 0, 10); // 10
 * clamp(-3, 0, 10); // 0
 */
export function clamp(value: number, min: number, max: number): number {
  if (min > max) {
    throw new RangeError(`clamp: min (${min}) must be <= max (${max})`);
  }
  return Math.min(Math.max(value, min), max);
}

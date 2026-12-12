/**
 * Whether `value` is neither `null` nor `undefined`, narrowing the type.
 *
 * @example
 * [1, null, 2].filter(isDefined); // number[]
 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/**
 * Whether `key` is an own property of `value` (not inherited), narrowing to
 * `keyof T`.
 */
export function hasOwn<T extends object>(value: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(value, key);
}

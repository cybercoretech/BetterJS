/**
 * `Object.entries` with `keyof T` keys instead of plain `string`.
 *
 * @example
 * for (const [key, value] of typedEntries({ a: 1, b: "x" })) {
 *   // key: "a" | "b", value: number | string
 * }
 */
export function typedEntries<T extends object>(value: T): Array<[keyof T, T[keyof T]]> {
  return Object.entries(value) as Array<[keyof T, T[keyof T]]>;
}

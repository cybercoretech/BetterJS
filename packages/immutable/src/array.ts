/**
 * A copy of `items` with `values` appended.
 *
 * @example
 * push([1, 2], 3, 4); // [1, 2, 3, 4]
 */
export function push<T>(items: readonly T[], ...values: T[]): T[] {
  return [...items, ...values];
}

/**
 * A copy of `items` without the item at `index`. Out-of-range indexes return
 * an unchanged copy.
 */
export function removeAt<T>(items: readonly T[], index: number): T[] {
  if (index < 0 || index >= items.length) return [...items];
  return [...items.slice(0, index), ...items.slice(index + 1)];
}

/**
 * A copy of `items` with the item at `index` replaced by `fn(item)`.
 *
 * @example
 * updateAt([1, 2, 3], 1, (n) => n * 10); // [1, 20, 3]
 */
export function updateAt<T>(items: readonly T[], index: number, fn: (item: T) => T): T[] {
  return items.map((item, i) => (i === index ? fn(item) : item));
}

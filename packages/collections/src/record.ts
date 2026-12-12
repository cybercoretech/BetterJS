/**
 * Groups items under a derived key, preserving order inside each group.
 *
 * @example
 * groupBy([1, 2, 3, 4], (n) => (n % 2 === 0 ? "even" : "odd"));
 * // { odd: [1, 3], even: [2, 4] }
 */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Record<K, T[]> {
  const groups = new Map<K, T[]>();
  items.forEach((item, index) => {
    const k = key(item, index);
    const list = groups.get(k);
    if (list) {
      list.push(item);
    } else {
      groups.set(k, [item]);
    }
  });
  return Object.fromEntries(groups) as Record<K, T[]>;
}

/**
 * Counts items per derived key.
 *
 * @example
 * countBy(["a", "b", "a"], (s) => s); // { a: 2, b: 1 }
 */
export function countBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Record<K, number> {
  const counts = new Map<K, number>();
  items.forEach((item, index) => {
    const k = key(item, index);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  return Object.fromEntries(counts) as Record<K, number>;
}

/**
 * Indexes items by a derived key. A later item with the same key wins.
 *
 * @example
 * indexBy(users, (user) => user.id); // { "1": user1, "2": user2 }
 */
export function indexBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Record<K, T> {
  const index = new Map<K, T>();
  items.forEach((item, i) => {
    index.set(key(item, i), item);
  });
  return Object.fromEntries(index) as Record<K, T>;
}

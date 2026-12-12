/**
 * Splits `items` into consecutive groups of at most `size`.
 *
 * @example
 * chunk([1, 2, 3, 4, 5], 2); // [[1, 2], [3, 4], [5]]
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`chunk: size must be an integer >= 1, got ${size}`);
  }
  const out: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    out.push(items.slice(index, index + size));
  }
  return out;
}

/**
 * Removes duplicates, keeping the first occurrence.
 *
 * @example
 * uniq([1, 2, 1, 3]); // [1, 2, 3]
 */
export function uniq<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

/**
 * Removes duplicates by a derived key, keeping the first occurrence.
 *
 * @example
 * uniqBy(users, (user) => user.email);
 */
export function uniqBy<T, K>(items: readonly T[], key: (item: T) => K): T[] {
  const seen = new Set<K>();
  const out: T[] = [];
  for (const item of items) {
    const k = key(item);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(item);
    }
  }
  return out;
}

/**
 * Pairs items of two arrays by index, up to the shorter length.
 *
 * @example
 * zip([1, 2], ["a", "b"]); // [[1, "a"], [2, "b"]]
 */
export function zip<A, B>(a: readonly A[], b: readonly B[]): Array<[A, B]> {
  const length = Math.min(a.length, b.length);
  const out: Array<[A, B]> = [];
  for (let index = 0; index < length; index++) {
    out.push([a[index] as A, b[index] as B]);
  }
  return out;
}

/**
 * Numbers from `start` (exclusive of `end`), like Python's `range`.
 *
 * With one argument, counts from 0 to `start`.
 *
 * @example
 * range(3); // [0, 1, 2]
 * range(1, 10, 3); // [1, 4, 7]
 * range(5, 0, -2); // [5, 3, 1]
 */
export function range(start: number, end?: number, step = 1): number[] {
  if (step === 0) {
    throw new RangeError("range: step must not be 0");
  }
  const from = end === undefined ? 0 : start;
  const to = end === undefined ? start : end;
  const out: number[] = [];
  if (step > 0) {
    for (let n = from; n < to; n += step) out.push(n);
  } else {
    for (let n = from; n > to; n += step) out.push(n);
  }
  return out;
}

/**
 * Drops `null` and `undefined`.
 *
 * @example
 * compact([1, null, 2, undefined]); // [1, 2]
 */
export function compact<T>(items: readonly (T | null | undefined)[]): T[] {
  return items.filter((item): item is T => item !== null && item !== undefined);
}

/**
 * Splits items into those that pass `predicate` and those that do not.
 *
 * @example
 * partition([1, 2, 3, 4], (n) => n % 2 === 0); // [[2, 4], [1, 3]]
 */
export function partition<T>(
  items: readonly T[],
  predicate: (item: T, index: number) => boolean,
): [T[], T[]] {
  const pass: T[] = [];
  const fail: T[] = [];
  items.forEach((item, index) => {
    (predicate(item, index) ? pass : fail).push(item);
  });
  return [pass, fail];
}

/**
 * Returns a sorted copy, ordering by a derived key. The sort is stable.
 *
 * @example
 * sortBy(users, (user) => user.name);
 */
export function sortBy<T>(items: readonly T[], key: (item: T) => string | number): T[] {
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka < kb) return -1;
    if (ka > kb) return 1;
    return 0;
  });
}

/**
 * The item with the smallest key, or `undefined` when empty.
 */
export function minBy<T>(items: readonly T[], key: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestKey = Number.POSITIVE_INFINITY;
  for (const item of items) {
    const k = key(item);
    if (best === undefined || k < bestKey) {
      best = item;
      bestKey = k;
    }
  }
  return best;
}

/**
 * The item with the largest key, or `undefined` when empty.
 */
export function maxBy<T>(items: readonly T[], key: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestKey = Number.NEGATIVE_INFINITY;
  for (const item of items) {
    const k = key(item);
    if (best === undefined || k > bestKey) {
      best = item;
      bestKey = k;
    }
  }
  return best;
}

/**
 * Sums a derived number over every item. `0` when empty.
 */
export function sumBy<T>(items: readonly T[], key: (item: T) => number): number {
  let total = 0;
  for (const item of items) total += key(item);
  return total;
}

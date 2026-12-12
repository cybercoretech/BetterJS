/**
 * Returns its argument unchanged. Useful as a default callback.
 */
export function identity<T>(value: T): T {
  return value;
}

/**
 * Does nothing. Useful as a default callback.
 */
export function noop(): void {
  // intentionally empty
}

/**
 * Wraps `fn` so it runs at most once; later calls return the first result.
 *
 * @example
 * const connect = once(() => openConnection());
 * connect(); // opens
 * connect(); // same connection, no second open
 */
export function once<T>(fn: () => T): () => T {
  let cached: { value: T } | undefined;
  return () => {
    if (!cached) cached = { value: fn() };
    return cached.value;
  };
}

/**
 * Runs `fn` for its side effect and returns `value` unchanged. Useful in the
 * middle of a chain.
 *
 * @example
 * const user = tap(fetchUser(), (u) => log(u));
 */
export function tap<T>(value: T, fn: (value: T) => void): T {
  fn(value);
  return value;
}

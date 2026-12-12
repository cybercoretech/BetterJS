/**
 * A promise whose settlement is controlled from the outside.
 */
export interface Deferred<T> {
  /** The promise to await. */
  readonly promise: Promise<T>;
  /** Resolves the promise. */
  readonly resolve: (value: T | PromiseLike<T>) => void;
  /** Rejects the promise. */
  readonly reject: (reason?: unknown) => void;
}

/**
 * Creates a {@link Deferred}: a promise plus its `resolve` and `reject`.
 *
 * Useful when a value becomes available later, or when bridging callbacks
 * into `await`.
 *
 * @example
 * const d = deferred<number>();
 * setTimeout(() => d.resolve(42), 10);
 * const value = await d.promise; // 42
 */
export function deferred<T>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

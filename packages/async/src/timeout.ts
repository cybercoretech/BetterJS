/**
 * The error {@link withTimeout} rejects with when time runs out.
 */
export class TimeoutError extends Error {
  /** The timeout in milliseconds. */
  readonly ms: number;

  constructor(ms: number) {
    super(`Operation timed out after ${ms}ms`);
    this.name = "TimeoutError";
    this.ms = ms;
  }
}

/**
 * Options for {@link withTimeout}.
 */
export interface WithTimeoutOptions {
  /** Aborts the wait early; the returned promise then rejects with the reason. */
  signal?: AbortSignal;
}

/**
 * Settles with `input`, or rejects with a {@link TimeoutError} after `ms`.
 *
 * This only stops *waiting*: the underlying operation is not cancelled. If it
 * has side effects or keeps resources alive, pass a signal of your own into it.
 *
 * @example
 * try {
 *   const data = await withTimeout(fetch(url), 5000);
 * } catch (error) {
 *   if (error instanceof TimeoutError) {
 *     // took too long
 *   }
 * }
 */
export function withTimeout<T>(
  input: PromiseLike<T>,
  ms: number,
  options: WithTimeoutOptions = {},
): Promise<T> {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`withTimeout: ms must be a finite number >= 0, got ${ms}`);
  }
  const { signal } = options;

  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error("Aborted"));
      return;
    }

    const cleanup = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };

    const onAbort = (): void => {
      cleanup();
      reject(signal?.reason ?? new Error("Aborted"));
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new TimeoutError(ms));
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });

    Promise.resolve(input).then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error: unknown) => {
        cleanup();
        reject(error);
      },
    );
  });
}

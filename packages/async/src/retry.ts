import { sleep } from "./sleep.js";

/**
 * Options for {@link retry}.
 */
export interface RetryOptions {
  /** Total attempts, including the first. Defaults to `3`. */
  attempts?: number;
  /** Base delay between attempts in milliseconds. Defaults to `100`. */
  delay?: number;
  /** Multiplier applied to the delay after each failure. Defaults to `2`. */
  backoff?: number;
  /** Upper bound for a single delay in milliseconds. Defaults to `5000`. */
  maxDelay?: number;
  /** Return false to stop retrying a given error. Defaults to always retry. */
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  /** Aborts the delays; the retry then rejects with the reason. */
  signal?: AbortSignal;
}

/**
 * Calls `fn` until it succeeds, retrying failures with exponential backoff.
 *
 * `fn` receives the 1-based attempt number. The last error is rethrown when
 * all attempts fail or `shouldRetry` returns false.
 *
 * @example
 * const response = await retry(
 *   () => fetch("https://example.com"),
 *   { attempts: 5, delay: 200 },
 * );
 */
export async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const {
    attempts = 3,
    delay = 100,
    backoff = 2,
    maxDelay = 5000,
    shouldRetry = () => true,
    signal,
  } = options;

  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new RangeError(`retry: attempts must be an integer >= 1, got ${attempts}`);
  }
  if (delay < 0 || maxDelay < 0) {
    throw new RangeError("retry: delay and maxDelay must be >= 0");
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !shouldRetry(error, attempt)) {
        throw error;
      }
      const wait = Math.min(delay * backoff ** (attempt - 1), maxDelay);
      if (wait > 0) {
        await sleep(wait, signal ? { signal } : {});
      }
    }
  }
  // Unreachable: the loop either returns or throws.
  throw lastError;
}

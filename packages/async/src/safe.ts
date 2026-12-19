import { fromPromise, type Result } from "@betterjs-dev/result";
import { mapLimit, type MapLimitOptions } from "./concurrency.js";
import { retry, type RetryOptions } from "./retry.js";
import { withTimeout, type WithTimeoutOptions } from "./timeout.js";

// Runs `start` and turns every outcome into a Result: a value, a rejection,
// or a synchronous throw (such as a RangeError for invalid arguments).
function settle<T>(start: () => PromiseLike<T>): Promise<Result<T, unknown>> {
  return fromPromise(new Promise<T>((resolve) => resolve(start())));
}

/**
 * {@link retry}, but returns a `Result` instead of throwing.
 *
 * Never rejects: the last error, an abort reason or an invalid option comes
 * back as `err`.
 *
 * @example
 * const response = await safeRetry(() => fetch(url), { attempts: 5 });
 * if (!response.ok) console.error("gave up:", response.error);
 */
export function safeRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options?: RetryOptions,
): Promise<Result<T, unknown>> {
  return settle(() => retry(fn, options));
}

/**
 * {@link withTimeout}, but returns a `Result` instead of throwing.
 *
 * Never rejects: a {@link TimeoutError}, the input's rejection, an abort
 * reason or an invalid timeout comes back as `err`. Like `withTimeout`, it
 * stops waiting but does not cancel the operation itself.
 *
 * @example
 * const result = await safeWithTimeout(fetch(url), 5000);
 * if (!result.ok && result.error instanceof TimeoutError) {
 *   // took too long
 * }
 */
export function safeWithTimeout<T>(
  input: PromiseLike<T>,
  ms: number,
  options?: WithTimeoutOptions,
): Promise<Result<T, unknown>> {
  return settle(() => withTimeout(input, ms, options));
}

/**
 * {@link mapLimit}, but returns a `Result` instead of throwing.
 *
 * Never rejects: the first error, an abort reason or an invalid limit comes
 * back as `err`.
 *
 * @example
 * const pages = await safeMapLimit(urls, 8, (url) => fetch(url).then((r) => r.text()));
 */
export function safeMapLimit<T, U>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<U>,
  options?: MapLimitOptions,
): Promise<Result<U[], unknown>> {
  return settle(() => mapLimit(items, limit, fn, options));
}

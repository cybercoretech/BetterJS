/**
 * Fetch with retries and a timeout
 *
 * Network calls fail in ways that fix themselves (a 503, a dropped
 * connection, a request that hangs) and ways that don't (a 404). This retries
 * only the first kind, waits longer after each failure, and gives each attempt
 * its own deadline, aborting a request that hangs. The caller gets a
 * `Result`, so a failure is a value it has to handle, not an exception it
 * might forget.
 *
 * This is how it works underneath, built from `@betterjs-dev/async`. For real
 * code, the previous recipe's `@betterjs-dev/http` does all of it in one call.
 */
import { safeRetry, withTimeout } from "@betterjs-dev/async";
import type { Result } from "@betterjs-dev/result";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`${url} answered ${status}`);
    this.name = "HttpError";
    this.status = status;
  }
}

type Fetch = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;

export interface GetJsonOptions {
  /** Defaults to the global `fetch`; tests pass a fake. */
  fetch?: Fetch;
  /** Deadline for each attempt. */
  timeoutMs?: number;
  /** Wait before the first retry; doubles after each one. */
  delay?: number;
}

export function getJson<T = unknown>(
  url: string,
  { fetch: fetchImpl = fetch, timeoutMs = 5000, delay = 200 }: GetJsonOptions = {},
): Promise<Result<T, unknown>> {
  return safeRetry(
    async () => {
      const controller = new AbortController();
      try {
        const response = await withTimeout(
          fetchImpl(url, { signal: controller.signal }),
          timeoutMs,
        );
        if (!response.ok) throw new HttpError(response.status, url);
        return (await response.json()) as T;
      } catch (error) {
        controller.abort(); // don't leave a hung request running
        throw error;
      }
    },
    {
      attempts: 3,
      delay,
      backoff: 2,
      // A 4xx won't fix itself: retry only server errors, timeouts and network failures.
      shouldRetry: (error) => !(error instanceof HttpError && error.status < 500),
    },
  );
}

/**
 * Options for {@link sleep}.
 */
export interface SleepOptions {
  /** Aborts the wait; the returned promise then rejects with the reason. */
  signal?: AbortSignal;
}

/**
 * Resolves after `ms` milliseconds.
 *
 * Rejects with the signal's reason if `signal` aborts before the wait ends.
 *
 * @example
 * await sleep(250);
 * await sleep(1000, { signal: controller.signal });
 */
export function sleep(ms: number, options: SleepOptions = {}): Promise<void> {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`sleep: ms must be a finite number >= 0, got ${ms}`);
  }
  const { signal } = options;

  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error("Aborted"));
      return;
    }

    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason ?? new Error("Aborted"));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

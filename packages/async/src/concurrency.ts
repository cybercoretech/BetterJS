/**
 * A counter that lets at most `limit` tasks run at once.
 */
export interface Semaphore {
  /** How many tasks may run at once. */
  readonly size: number;
  /**
   * Waits for a slot. Resolves with a release function; call it exactly once
   * when the task is done. Repeated calls are ignored.
   */
  acquire(): Promise<() => void>;
  /** Acquires a slot, runs `fn`, and releases the slot afterwards. */
  run<T>(fn: () => Promise<T>): Promise<T>;
}

/**
 * Creates a {@link Semaphore} limiting concurrency to `limit`.
 *
 * @example
 * const limit = createSemaphore(3);
 * await Promise.all(urls.map((url) => limit.run(() => fetch(url))));
 */
export function createSemaphore(limit: number): Semaphore {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`createSemaphore: limit must be an integer >= 1, got ${limit}`);
  }

  let available = limit;
  const waiters: Array<() => void> = [];

  const release = (): void => {
    const next = waiters.shift();
    if (next) {
      next();
    } else {
      available++;
    }
  };

  const acquire = (): Promise<() => void> =>
    new Promise((resolve) => {
      const grant = (): void => {
        let released = false;
        resolve(() => {
          if (released) return;
          released = true;
          release();
        });
      };
      if (available > 0) {
        available--;
        grant();
      } else {
        waiters.push(grant);
      }
    });

  const run = async <T>(fn: () => Promise<T>): Promise<T> => {
    const releaseSlot = await acquire();
    try {
      return await fn();
    } finally {
      releaseSlot();
    }
  };

  return { size: limit, acquire, run };
}

/**
 * Options for {@link mapLimit}.
 */
export interface MapLimitOptions {
  /** Stops starting new items once aborted; in-flight items still finish. */
  signal?: AbortSignal;
}

/**
 * Like `Promise.all(items.map(fn))`, but runs at most `limit` calls at once.
 *
 * Results keep the order of `items`. Rejects with the first error; items
 * already running finish, but no new ones start.
 *
 * @example
 * const contents = await mapLimit(files, 8, (file) => readFile(file));
 */
export async function mapLimit<T, U>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<U>,
  options: MapLimitOptions = {},
): Promise<U[]> {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`mapLimit: limit must be an integer >= 1, got ${limit}`);
  }
  const { signal } = options;

  const results = new Array<U>(items.length);
  let next = 0;
  let failed = false;

  const worker = async (): Promise<void> => {
    while (!failed) {
      const index = next++;
      if (index >= items.length) return;
      if (signal?.aborted) {
        throw signal.reason ?? new Error("Aborted");
      }
      try {
        results[index] = await fn(items[index] as T, index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };

  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

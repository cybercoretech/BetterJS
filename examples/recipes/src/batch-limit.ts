/**
 * Process many items, a few at a time, and keep every failure
 *
 * `Promise.all` starts everything at once and rejects on the first failure.
 * For 1,000 uploads you usually want neither: `mapLimit` keeps at most
 * `limit` running, and wrapping each job in `fromPromise` turns its failure
 * into a value, so one bad item can't stop the batch. Results come back in
 * input order. (`safeMapLimit` is the other choice when the first failure
 * should stop everything.)
 */
import { mapLimit } from "@betterjs-dev/async";
import { fromPromise } from "@betterjs-dev/result";

export interface BatchReport<U> {
  done: U[];
  failed: { id: number; reason: string }[];
}

export async function processAll<U>(
  ids: readonly number[],
  work: (id: number) => Promise<U>,
  limit = 5,
): Promise<BatchReport<U>> {
  const settled = await mapLimit(ids, limit, async (id) => ({
    id,
    result: await fromPromise(work(id)),
  }));

  const report: BatchReport<U> = { done: [], failed: [] };
  for (const { id, result } of settled) {
    if (result.ok) report.done.push(result.value);
    else {
      const reason = result.error instanceof Error ? result.error.message : String(result.error);
      report.failed.push({ id, reason });
    }
  }
  return report;
}

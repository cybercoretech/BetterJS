import { mapLimit, safeRetry } from "@betterjs-dev/async";

// 3 attempts in total, waiting 200 ms, then 400 ms. Never rejects: returns a Result.
export const getWithRetry = (load: () => Promise<string>) =>
  safeRetry(load, { attempts: 3, delay: 200 });

// At most 5 at once, results in input order. Rejects on the first failure.
export const loadAll = (urls: readonly string[], load: (url: string) => Promise<string>) =>
  mapLimit(urls, 5, load);

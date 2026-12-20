import { withTimeout, safeRetry } from "@betterjs-dev/async";

// Each attempt gets its own time limit; three attempts, waiting 10 ms then 20 ms.
export const loadName = (load: () => Promise<string>, { timeoutMs = 2000 } = {}) =>
  safeRetry(() => withTimeout(load(), timeoutMs), { attempts: 3, delay: 10 });

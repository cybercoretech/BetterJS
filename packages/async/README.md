# @nothingface1/async

Async control-flow and promise utilities for TypeScript and JavaScript.

## Install

```sh
pnpm add @nothingface1/async
```

## API

| Function                                  | Purpose                                                |
| ----------------------------------------- | ------------------------------------------------------ |
| `sleep(ms, { signal? })`                  | Wait, optionally abortable                             |
| `deferred<T>()`                           | A promise with outside `resolve` / `reject`            |
| `withTimeout(promise, ms, { signal? })`   | Stop waiting after `ms`, rejecting with `TimeoutError` |
| `retry(fn, options?)`                     | Retry with exponential backoff                         |
| `createSemaphore(limit)`                  | Cap how many tasks run at once                         |
| `mapLimit(items, limit, fn, { signal? })` | `Promise.all` with bounded concurrency                 |

## Usage

```ts
import { mapLimit, retry, sleep, withTimeout, TimeoutError } from "@nothingface1/async";

// At most 8 downloads at once
const pages = await mapLimit(urls, 8, (url) => fetch(url).then((r) => r.text()));

// Retry a flaky call
const response = await retry(() => fetch(url), { attempts: 5, delay: 200 });

// Give up waiting after 5 seconds
try {
  await withTimeout(work(), 5000);
} catch (error) {
  if (error instanceof TimeoutError) {
    // took too long
  }
}

// Abortable pause
await sleep(250, { signal: controller.signal });
```

## Design notes

- `withTimeout` stops waiting; it does not cancel the underlying operation.
  Pass a signal into the operation itself if it needs cancelling.
- `sleep`, `withTimeout`, `retry` and `mapLimit` accept an `AbortSignal` where a
  wait can be interrupted.
- `mapLimit` preserves input order and stops starting new items after the first
  failure; already-running items finish.
- Invalid arguments (negative durations, non-positive limits) throw
  `RangeError` rather than silently coercing.

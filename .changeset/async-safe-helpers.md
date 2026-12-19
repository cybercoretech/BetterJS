---
"@betterjs-dev/async": minor
---

Add `safeRetry`, `safeWithTimeout` and `safeMapLimit`: the same behaviour as `retry`, `withTimeout` and `mapLimit`, but they return a `Result` from `@betterjs-dev/result` and never throw or reject. Every failure, including invalid arguments, comes back as `err`. `@betterjs-dev/async` now depends on `@betterjs-dev/result`.

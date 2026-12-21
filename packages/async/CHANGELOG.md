# @betterjs-dev/async

## 0.2.1

### Patch Changes

- Updated dependencies [04914da]
  - @betterjs-dev/result@0.2.0

## 0.2.0

### Minor Changes

- 0c3de85: Add `safeRetry`, `safeWithTimeout` and `safeMapLimit`: the same behaviour as `retry`, `withTimeout` and `mapLimit`, but they return a `Result` from `@betterjs-dev/result` and never throw or reject. Every failure, including invalid arguments, comes back as `err`. `@betterjs-dev/async` now depends on `@betterjs-dev/result`.

## 0.1.1

### Patch Changes

- 5caeb72: Add repository, homepage and issue links to the package metadata, and publish with npm provenance.

## 0.1.0

### Minor Changes

- 0c03a7a: Initial public release: `Result<T, E>` for explicit success/failure handling, and async utilities (`sleep`, `deferred`, `withTimeout`, `retry`, `createSemaphore`, `mapLimit`).

# @betterjs-dev/core

## 0.1.1

### Patch Changes

- 5caeb72: Add repository, homepage and issue links to the package metadata, and publish with npm provenance.

## 0.1.0

### Minor Changes

- 4411fca: Add `@betterjs-dev/core`: shared primitives for the ecosystem. `BetterJsError` is a base error carrying a stable `code` and the original `cause`, and `createEmitter<T>()` is a minimal typed event emitter (`on`, `once`, `off`, `emit`, `size`). Deliberately not an umbrella of re-exports.

# @nothingface1/core

## 0.1.0

### Minor Changes

- 4411fca: Add `@nothingface1/core`: shared primitives for the ecosystem. `BetterJsError` is a base error carrying a stable `code` and the original `cause`, and `createEmitter<T>()` is a minimal typed event emitter (`on`, `once`, `off`, `emit`, `size`). Deliberately not an umbrella of re-exports.

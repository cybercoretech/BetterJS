---
"@better-js/core": minor
---

Add `@better-js/core`: shared primitives for the ecosystem. `BetterJsError` is a base error carrying a stable `code` and the original `cause`, and `createEmitter<T>()` is a minimal typed event emitter (`on`, `once`, `off`, `emit`, `size`). Deliberately not an umbrella of re-exports.

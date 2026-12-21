# @betterjs-dev/result

## 0.2.0

### Minor Changes

- 04914da: `err` keeps a literal error type: `err("not-found")` is now `Err<"not-found">` instead of `Err<string>`, so a union of error codes can be checked and switched on. It still takes any value, `unknown` and generic errors included, and object errors are unchanged.

  This is a type-only change with no runtime difference. One pattern stops compiling: reassigning a variable that was inferred from `err("a")` to `err("b")`. Give that variable a type, such as `let r: Result<number, string> = err("a")`.

## 0.1.1

### Patch Changes

- 5caeb72: Add repository, homepage and issue links to the package metadata, and publish with npm provenance.

## 0.1.0

### Minor Changes

- 0c03a7a: Initial public release: `Result<T, E>` for explicit success/failure handling, and async utilities (`sleep`, `deferred`, `withTimeout`, `retry`, `createSemaphore`, `mapLimit`).

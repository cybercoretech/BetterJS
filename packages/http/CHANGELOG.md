# @betterjs-dev/http

## 0.3.1

### Patch Changes

- Updated dependencies [04914da]
  - @betterjs-dev/result@0.2.0

## 0.3.0

### Minor Changes

- c855d3f: New package: a small fetch-based HTTP client that returns a `Result`. Timeouts that abort the request, retries only for methods that are safe to repeat (with jitter and `Retry-After`), a body size limit, any Standard Schema to check and type the body, and a typed error union to switch on.

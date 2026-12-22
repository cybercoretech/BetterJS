# @betterjs-dev/validation

## 0.2.2

### Patch Changes

- 7f649cd: `string()` and `boolean()` error messages now show the received value for strings, numbers and booleans, like `number()` already did. For example, `string().safeParse(7)` now says `expected string, got 7` instead of `expected string, got number`.

## 0.2.1

### Patch Changes

- Updated dependencies [04914da]
  - @betterjs-dev/result@0.2.0

## 0.2.0

### Minor Changes

- 17b8d69: Support Standard Schema v1 both ways: every validator now exposes `~standard` (vendor `"betterjs"`), so it works in tools such as tRPC, Hono and TanStack Form, and the new `fromStandard(schema)` wraps a schema from zod, valibot, arktype or any other Standard Schema library into async `parse` / `safeParse` that return a `Result` with a `ValidationError`. The spec types are exported as `StandardSchemaV1`.

## 0.1.1

### Patch Changes

- 5caeb72: Add repository, homepage and issue links to the package metadata, and publish with npm provenance.
- Updated dependencies [5caeb72]
  - @betterjs-dev/result@0.1.1

## 0.1.0

### Minor Changes

- ad892ea: Add `@betterjs-dev/validation`: runtime validators for primitives, literals, arrays, objects and unions, with `parse`/`safeParse`, `optional`, `nullable`, `refine` and `transform`, plus `Infer` type extraction.

### Patch Changes

- Updated dependencies [0c03a7a]
  - @betterjs-dev/result@0.1.0

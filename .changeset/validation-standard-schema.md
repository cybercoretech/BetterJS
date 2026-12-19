---
"@betterjs-dev/validation": minor
---

Support Standard Schema v1 both ways: every validator now exposes `~standard` (vendor `"betterjs"`), so it works in tools such as tRPC, Hono and TanStack Form, and the new `fromStandard(schema)` wraps a schema from zod, valibot, arktype or any other Standard Schema library into async `parse` / `safeParse` that return a `Result` with a `ValidationError`. The spec types are exported as `StandardSchemaV1`.

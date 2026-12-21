---
"@betterjs-dev/validation": patch
---

`string()` and `boolean()` error messages now show the received value for strings, numbers and booleans, like `number()` already did. For example, `string().safeParse(7)` now says `expected string, got 7` instead of `expected string, got number`.

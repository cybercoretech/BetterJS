# @betterjs-dev/handler

## 0.3.0

### Minor Changes

- 6b89931: New package: write a route handler without try/catch. `handle(spec, fn)` checks the params, query and JSON body with any Standard Schema, runs your function with typed input, and turns the `Result` it returns into a `Response`. Every error is RFC 9457 problem details; bad input is a 400, 413 or 415; your errors get the status your `errors` mapping gives them; anything thrown is a 500 that says nothing internal. Web standard, so it plugs into Hono, Next.js, Bun, Deno and Workers.

# @betterjs-dev/handler

## 0.3.1

### Patch Changes

- 7f94378: A `maxBytes` that is not a number >= 0 no longer turns the body limit off. Before, `maxBytes: NaN`, which is what `Number(process.env.MAX_BODY)` gives when the variable is unset, accepted bodies of any size. Now every request answers 500 and `onError` gets a `RangeError` naming `maxBytes`, so the mistake shows on the first request. `Infinity` still turns the limit off on purpose.

## 0.3.0

### Minor Changes

- 6b89931: New package: write a route handler without try/catch. `handle(spec, fn)` checks the params, query and JSON body with any Standard Schema, runs your function with typed input, and turns the `Result` it returns into a `Response`. Every error is RFC 9457 problem details; bad input is a 400, 413 or 415; your errors get the status your `errors` mapping gives them; anything thrown is a 500 that says nothing internal. Web standard, so it plugs into Hono, Next.js, Bun, Deno and Workers.

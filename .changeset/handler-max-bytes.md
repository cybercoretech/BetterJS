---
"@betterjs-dev/handler": patch
---

A `maxBytes` that is not a number >= 0 no longer turns the body limit off. Before, `maxBytes: NaN`, which is what `Number(process.env.MAX_BODY)` gives when the variable is unset, accepted bodies of any size. Now every request answers 500 and `onError` gets a `RangeError` naming `maxBytes`, so the mistake shows on the first request. `Infinity` still turns the limit off on purpose.

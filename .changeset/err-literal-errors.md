---
"@betterjs-dev/result": minor
---

`err` keeps a literal error type: `err("not-found")` is now `Err<"not-found">` instead of `Err<string>`, so a union of error codes can be checked and switched on. It still takes any value, `unknown` and generic errors included, and object errors are unchanged.

This is a type-only change with no runtime difference. One pattern stops compiling: reassigning a variable that was inferred from `err("a")` to `err("b")`. Give that variable a type, such as `let r: Result<number, string> = err("a")`.

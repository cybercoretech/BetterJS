# @betterjs-dev/immutable

[![npm](https://img.shields.io/npm/v/@betterjs-dev/immutable?label=npm)](https://www.npmjs.com/package/@betterjs-dev/immutable)
[![size](https://img.shields.io/bundlejs/size/@betterjs-dev/immutable?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/immutable)
[![licence: MIT](https://img.shields.io/npm/l/@betterjs-dev/immutable)](https://github.com/cybercoretech/BetterJS/blob/main/LICENSE)

Immutable data helpers and patterns for TypeScript and JavaScript. Every
function returns a new value (or a frozen one) and never changes its input's
contents.

## Install

```sh
pnpm add @betterjs-dev/immutable
```

## API

| Function                                  | Does                              |
| ----------------------------------------- | --------------------------------- |
| `getIn(value, path)`                      | Read a nested value               |
| `setIn(value, path, replacement)`         | Copy with a nested value replaced |
| `updateIn(value, path, fn)`               | Copy with `fn` applied at a path  |
| `mergeDeep(base, patch)`                  | Deep merge; arrays are replaced   |
| `freezeDeep(value)`                       | Recursively `Object.freeze`       |
| `pick(value, keys)` / `omit(value, keys)` | Copy with keys kept / dropped     |
| `push(items, ...values)`                  | Copy with values appended         |
| `removeAt(items, index)`                  | Copy without one item             |
| `updateAt(items, index, fn)`              | Copy with one item replaced       |

## Usage

```ts
import { getIn, mergeDeep, setIn, updateIn } from "@betterjs-dev/immutable";

const next = setIn(state, ["user", "name"], "Ada");
const bumped = updateIn(cart, ["items", 0, "qty"], (qty) => (qty as number) + 1);
const merged = mergeDeep(config, { server: { port: 8080 } });
const name = getIn<string>(next, ["user", "name"]);
```

## Design notes

- **Structural sharing:** `setIn` copies only the objects and arrays along the
  path; untouched branches keep their identity, so `===` checks still work.
- `mergeDeep` merges plain objects recursively but replaces arrays and
  non-plain values (dates, regexes, class instances). `undefined` patch values
  are ignored.
- `freezeDeep` freezes the given value in place; use it on values you own.
- Paths are arrays of keys and indexes: `["a", 0, "b"]`.

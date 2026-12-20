# @betterjs-dev/types

[![npm](https://img.shields.io/npm/v/@betterjs-dev/types?label=npm)](https://www.npmjs.com/package/@betterjs-dev/types)
[![licence: MIT](https://img.shields.io/npm/l/@betterjs-dev/types)](https://github.com/cybercoretech/BetterJS/blob/main/LICENSE)

Reusable TypeScript types and type-level utilities. Types only: nothing is
emitted at runtime.

## Install

```sh
pnpm add @betterjs-dev/types
```

## API

| Type                                     | Does                                             |
| ---------------------------------------- | ------------------------------------------------ |
| `Brand<T, B>` / `Unbrand<T>`             | Nominal typing over a base type                  |
| `Prettify<T>`                            | Flattens intersections for readable editor hints |
| `DeepReadonly<T>`                        | Readonly at every depth                          |
| `DeepPartial<T>`                         | Optional at every depth                          |
| `JsonValue` / `JsonObject` / `JsonArray` | What JSON can hold                               |
| `NonEmptyArray<T>`                       | An array with at least one item                  |
| `Dictionary<T>`                          | `Record<string, T>`                              |
| `Maybe<T>`                               | `T                                               | null | undefined` |
| `Primitive`                              | JavaScript primitive values                      |
| `LooseAutocomplete<T>`                   | Literal suggestions while accepting any string   |
| `RequireAtLeastOne<T, Keys>`             | At least one of `Keys` present                   |
| `RequireExactlyOne<T, Keys>`             | Exactly one of `Keys` present                    |
| `XOR<T, U>`                              | One of two types, never both                     |
| `UnionToIntersection<U>`                 | Turns a union into an intersection               |

## Usage

```ts
import type { Brand, JsonValue, NonEmptyArray, RequireExactlyOne } from "@betterjs-dev/types";

type UserId = Brand<string, "UserId">;
type Payload = JsonValue;
type Items = NonEmptyArray<string>;
type Auth = RequireExactlyOne<{ password?: string; token?: string }>;
```

## Testing

Because there is no runtime code, the meaningful tests are type assertions with
`expectTypeOf`. They live in `src/types.test.ts` and are enforced by:

```sh
pnpm typecheck   # checks the assertions with tsc
pnpm test        # runs the file (assertions are no-ops at runtime)
```

# @betterjs-dev/validation

Runtime validation and data-shape checking for TypeScript and JavaScript.

TypeScript types vanish at runtime. This package checks the data that actually
arrives from JSON, files, networks, or untyped JavaScript callers, and returns
the same type you declared.

## Install

```sh
pnpm add @betterjs-dev/validation
```

## Usage

```ts
import { array, number, object, string, union, literal } from "@betterjs-dev/validation";

const user = object({
  name: string(),
  age: number().optional(),
  role: union([literal("admin"), literal("member")]),
  tags: array(string()),
});

type User = Infer<typeof user>; // { name: string; age?: number; role: "admin" | "member"; tags: string[] }

// Throws ValidationError on invalid input
const value = user.parse(JSON.parse(raw));

// Or get a Result instead of an exception
const result = user.safeParse(JSON.parse(raw));
if (result.ok) {
  use(result.value);
} else {
  for (const issue of result.error.issues) {
    console.log(issue.path.join("."), issue.message);
  }
}
```

## API

| Function         | Validates                                                      |
| ---------------- | -------------------------------------------------------------- |
| `string()`       | Strings                                                        |
| `number()`       | Finite numbers                                                 |
| `boolean()`      | Booleans                                                       |
| `literal(value)` | One exact literal                                              |
| `array(item)`    | Arrays of one validator                                        |
| `object(shape)`  | Objects; extra keys dropped, `optional()` keys become optional |
| `union(options)` | The first matching option                                      |
| `unknown()`      | Anything (escape hatch)                                        |

Every validator has:

| Method                  | Does                                                |
| ----------------------- | --------------------------------------------------- |
| `parse(value)`          | Returns the typed value or throws `ValidationError` |
| `safeParse(value)`      | Returns `Result<T, ValidationError>`                |
| `.optional()`           | Also accepts `undefined`                            |
| `.nullable()`           | Also accepts `null`                                 |
| `.refine(fn, message?)` | Adds a predicate                                    |
| `.transform(fn)`        | Maps a valid value to a new type                    |

`Infer<typeof validator>` extracts the validated type.

## Design notes

- Failures are collected, not just the first one: a `ValidationError` carries
  every issue with its path (`["user", "tags", 1]`).
- No coercion: `number()` rejects `"3"`. Convert deliberately before
  validating.
- Object schemas drop unknown keys, so the output matches the declared type.
- `safeParse` returns a `Result` from `@betterjs-dev/result`.

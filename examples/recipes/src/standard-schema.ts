/**
 * Use a schema from another library
 *
 * Standard Schema is a small shared interface that zod, valibot, arktype and
 * others implement. `fromStandard` wraps any of them so the result comes back
 * as a BetterJS `Result`. It works the other way too: every BetterJS
 * validator is a Standard Schema, so tools that accept one (form libraries,
 * routers) take it as is. The schema below is hand-written to show the shape
 * without adding a dependency; a zod or valibot schema slots in the same way.
 */
import { fromStandard, number, type StandardSchemaV1 } from "@betterjs-dev/validation";

// What another library hands you: anything with a "~standard" property.
export const evenNumber: StandardSchemaV1<unknown, number> = {
  "~standard": {
    version: 1,
    vendor: "example",
    validate: (value) =>
      typeof value === "number" && value % 2 === 0
        ? { value }
        : { issues: [{ message: "must be even", path: [] }] },
  },
};

// In: any Standard Schema. Out: Promise<Result<number, ValidationError>>.
const Even = fromStandard(evenNumber);
export const parseEven = (value: unknown) => Even.safeParse(value);

// Out: a BetterJS validator that any Standard Schema consumer accepts.
export const port = number().refine(
  (n) => Number.isInteger(n) && n >= 1 && n <= 65535,
  "must be 1–65535",
);

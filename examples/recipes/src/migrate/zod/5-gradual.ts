import { fromStandard, type StandardSchemaV1 } from "@betterjs-dev/validation";

// Wrap a schema you already have (zod 4, valibot, arktype…) and get the
// same Result as a BetterJS schema, so the rest of your code can switch first.
export const checkOrder = <T>(schema: StandardSchemaV1<unknown, T>, input: unknown) =>
  fromStandard(schema).safeParse(input);

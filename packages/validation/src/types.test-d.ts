import { describe, expectTypeOf, it } from "vitest";
import type { Result } from "@betterjs-dev/result";
import {
  array,
  boolean,
  literal,
  number,
  object,
  string,
  union,
  type Infer,
  type ValidationError,
  type Validator,
} from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

describe("validation types", () => {
  it("primitives and literals", () => {
    expectTypeOf(string()).toEqualTypeOf<Validator<string>>();
    expectTypeOf<Infer<ReturnType<typeof number>>>().toEqualTypeOf<number>();
    expectTypeOf(literal("admin")).toEqualTypeOf<Validator<"admin">>();
    expectTypeOf(literal(3)).toEqualTypeOf<Validator<3>>();
  });

  it("objects infer required and optional keys", () => {
    const User = object({
      name: string(),
      age: number().optional(),
      tags: array(string()),
      admin: boolean().nullable(),
    });
    type User = Infer<typeof User>;
    expectTypeOf(User.parse).returns.toEqualTypeOf<User>();
    expectTypeOf<User["name"]>().toEqualTypeOf<string>();
    expectTypeOf<User["tags"]>().toEqualTypeOf<string[]>();
    expectTypeOf<User["admin"]>().toEqualTypeOf<boolean | null>();
    expectTypeOf<Pick<User, "age">>().toEqualTypeOf<{ age?: number }>();

    const ada: User = { name: "Ada", tags: [], admin: null }; // age may be left out
    void ada;
    // @ts-expect-error: name is required
    const nameless: User = { tags: [], admin: null };
    void nameless;
  });

  it("union and transform", () => {
    expectTypeOf(union([literal("a"), literal("b")])).toEqualTypeOf<Validator<"a" | "b">>();
    expectTypeOf(string().transform((s) => s.length)).toEqualTypeOf<Validator<number>>();
    // @ts-expect-error: refine's check receives the validated type
    string().refine((n: number) => n > 0);
  });

  it("parse returns the type, safeParse a Result", () => {
    const Port = number();
    expectTypeOf(Port.parse).returns.toEqualTypeOf<number>();
    expectTypeOf(Port.safeParse).returns.toEqualTypeOf<Result<number, ValidationError>>();
  });
});

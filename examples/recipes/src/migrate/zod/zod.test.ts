import { describe, expect, expectTypeOf, it } from "vitest";
import type { StandardSchemaV1 } from "@betterjs-dev/validation";
import { User, type UserT } from "./1-schema.js";
import { signUp } from "./2-parse.js";
import { fieldErrors } from "./3-errors.js";
import { Email, Plan, Port, Username } from "./4-missing-pieces.js";
import { checkOrder } from "./5-gradual.js";

describe("1 · schemas", () => {
  it("infer the same type zod would", () => {
    expectTypeOf<UserT>().toEqualTypeOf<
      { name: string; tags: string[]; nickname: string | null } & { age?: number }
    >();
    expect(User.parse({ name: "Ada", tags: [], nickname: null })).toEqual({
      name: "Ada",
      tags: [],
      nickname: null,
    });
  });
});

describe("2 · parse and safeParse", () => {
  it("branch on ok instead of success", () => {
    expect(signUp({ name: "Ada", tags: ["math"], nickname: null, age: 36 })).toBe("welcome, Ada");
    expect(signUp({ name: 1 })).toBe("could not sign up: 3 problems");
  });
});

describe("3 · errors", () => {
  it("issues carry a path and a message, like zod's", () => {
    expect(fieldErrors({ name: 1, tags: ["a", 2], nickname: null })).toEqual({
      name: "expected string, got number",
      "tags.1": "expected string, got number",
    });
    expect(fieldErrors({ name: "Ada", tags: [], nickname: null })).toEqual({});
  });
});

describe("4 · pieces zod has built in", () => {
  it("formats and lengths become refine", () => {
    expect(Email.safeParse("ada@example.com").ok).toBe(true);
    expect(Email.safeParse("ada")).toEqual({
      ok: false,
      error: expect.objectContaining({ issues: [{ path: [], message: "not an email address" }] }),
    });
    expect(Username.safeParse("al").ok).toBe(false);
    expect(Username.safeParse("alan").ok).toBe(true);
  });

  it("enums become a union of literals", () => {
    expectTypeOf(Plan.parse).returns.toEqualTypeOf<"free" | "pro">();
    expect(Plan.safeParse("pro").ok).toBe(true);
    expect(Plan.safeParse("gold").ok).toBe(false);
  });

  it("coercion becomes transform, then refine", () => {
    expect(Port.parse("8080")).toBe(8080);
    expect(Port.safeParse("eighty").ok).toBe(false);
  });
});

describe("5 · keep your zod schemas while you switch", () => {
  // Stands in for a zod schema: zod 4 implements this Standard Schema interface.
  const ZodOrder: StandardSchemaV1<unknown, { id: string }> = {
    "~standard": {
      version: 1,
      vendor: "zod",
      validate: (value) =>
        typeof value === "object" &&
        value !== null &&
        typeof (value as { id?: unknown }).id === "string"
          ? { value: { id: (value as { id: string }).id } }
          : { issues: [{ message: "Invalid input: expected string", path: ["id"] }] },
    },
  };

  it("fromStandard turns any Standard Schema into a Result", async () => {
    expect(await checkOrder(ZodOrder, { id: "A1" })).toEqual({ ok: true, value: { id: "A1" } });
    expect(await checkOrder(ZodOrder, {})).toEqual({
      ok: false,
      error: expect.objectContaining({
        issues: [{ path: ["id"], message: "Invalid input: expected string" }],
      }),
    });
  });

  it("and BetterJS schemas are Standard Schemas too", () => {
    expect(User["~standard"].vendor).toBeTypeOf("string");
  });
});

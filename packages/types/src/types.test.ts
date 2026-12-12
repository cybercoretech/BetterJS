import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  Brand,
  DeepPartial,
  DeepReadonly,
  Dictionary,
  JsonObject,
  JsonValue,
  LooseAutocomplete,
  Maybe,
  NonEmptyArray,
  Prettify,
  Primitive,
  RequireAtLeastOne,
  RequireExactlyOne,
  Unbrand,
  UnionToIntersection,
  XOR,
} from "./index.js";

// The expectTypeOf assertions below are checked by `pnpm typecheck`
// (tsconfig.test.json). At runtime they are no-ops, so each variable is also
// asserted with expect to keep the file meaningful and the linter happy.

describe("Brand / Unbrand", () => {
  it("makes a nominal type", () => {
    type UserId = Brand<string, "UserId">;
    expectTypeOf<UserId>().toMatchTypeOf<string>();

    const id: UserId = "abc" as UserId;
    // @ts-expect-error a plain string is not a UserId
    const bad: UserId = "abc";
    expect(id).toBe("abc");
    expect(bad).toBe("abc");
  });

  it("removes the brand", () => {
    expectTypeOf<Unbrand<Brand<string, "UserId">>>().toEqualTypeOf<string>();
  });
});

describe("Prettify", () => {
  it("flattens an intersection", () => {
    expectTypeOf<Prettify<{ a: 1 } & { b: 2 }>>().toEqualTypeOf<{ a: 1; b: 2 }>();
  });
});

describe("DeepReadonly / DeepPartial", () => {
  it("makes nested properties readonly", () => {
    type R = DeepReadonly<{ a: { b: number[] } }>;
    expectTypeOf<R["a"]["b"]>().toEqualTypeOf<readonly number[]>();
  });

  it("makes nested properties optional", () => {
    type P = DeepPartial<{ a: { b: number } }>;
    expectTypeOf<P>().toMatchTypeOf<{ a?: { b?: number } }>();
  });
});

describe("JSON types", () => {
  it("accepts JSON-shaped values", () => {
    expectTypeOf<{ a: number; b: string[] }>().toMatchTypeOf<JsonObject>();
    expectTypeOf<[1, "x", null]>().toMatchTypeOf<JsonValue>();
  });

  it("rejects non-JSON values", () => {
    expectTypeOf<Date>().not.toMatchTypeOf<JsonValue>();
    expectTypeOf<() => void>().not.toMatchTypeOf<JsonValue>();
  });
});

describe("NonEmptyArray", () => {
  it("keeps at least one item", () => {
    const xs: NonEmptyArray<number> = [1, 2];
    expectTypeOf(xs).toMatchTypeOf<number[]>();
    // @ts-expect-error an empty array is not a NonEmptyArray
    const empty: NonEmptyArray<number> = [];
    expect(xs).toEqual([1, 2]);
    expect(empty).toEqual([]);
  });
});

describe("small aliases", () => {
  it("Dictionary is a string-keyed record", () => {
    expectTypeOf<Dictionary<number>>().toEqualTypeOf<Record<string, number>>();
  });

  it("Maybe includes null and undefined", () => {
    expectTypeOf<Maybe<number>>().toEqualTypeOf<number | null | undefined>();
  });

  it("Primitive accepts primitives only", () => {
    expectTypeOf<string>().toMatchTypeOf<Primitive>();
    expectTypeOf<{ a: 1 }>().not.toMatchTypeOf<Primitive>();
  });

  it("LooseAutocomplete keeps literals while allowing any string", () => {
    type Color = LooseAutocomplete<"red" | "green">;
    const known: Color = "red";
    const other: Color = "anything";
    expect([known, other]).toEqual(["red", "anything"]);
  });
});

describe("exclusive object helpers", () => {
  it("RequireAtLeastOne needs one key", () => {
    type Opts = RequireAtLeastOne<{ a?: number; b?: number }>;
    const o1: Opts = { a: 1 };
    const o2: Opts = { b: 1 };
    const o3: Opts = { a: 1, b: 2 };
    // @ts-expect-error at least one key is required
    const o4: Opts = {};
    expect([o1, o2, o3, o4]).toHaveLength(4);
  });

  it("RequireExactlyOne needs exactly one key", () => {
    type Auth = RequireExactlyOne<{ password?: string; token?: string }>;
    const a1: Auth = { password: "x" };
    const a2: Auth = { token: "y" };
    // @ts-expect-error both keys is too many
    const a3: Auth = { password: "x", token: "y" };
    // @ts-expect-error no key is too few
    const a4: Auth = {};
    expect([a1, a2, a3, a4]).toHaveLength(4);
  });

  it("XOR allows one of two types, not both", () => {
    type Shape = XOR<{ circle: number }, { square: number }>;
    const s1: Shape = { circle: 1 };
    const s2: Shape = { square: 2 };
    // @ts-expect-error both variants is not allowed
    const s3: Shape = { circle: 1, square: 2 };
    expect([s1, s2, s3]).toHaveLength(3);
  });
});

describe("UnionToIntersection", () => {
  it("turns a union into an intersection", () => {
    type Both = UnionToIntersection<{ a: 1 } | { b: 2 }>;
    expectTypeOf<Both>().toMatchTypeOf<{ a: 1; b: 2 }>();
  });
});

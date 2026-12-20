import { describe, expectTypeOf, it } from "vitest";
import { assertNever, hasOwn, invariant, isDefined, once, tap, typedEntries } from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

describe("utils types", () => {
  it("invariant narrows like an if", () => {
    const value = null as string | null;
    invariant(value, "missing");
    expectTypeOf(value).toEqualTypeOf<string>();
  });

  it("isDefined narrows and filters", () => {
    const items = ["a", null, undefined] as (string | null | undefined)[];
    expectTypeOf(items.filter(isDefined)).toEqualTypeOf<string[]>();
  });

  it("assertNever only accepts what is left after every case", () => {
    const shape = "circle" as "circle" | "square";
    if (shape === "circle" || shape === "square") return;
    expectTypeOf(assertNever(shape)).toEqualTypeOf<never>();
  });

  it("assertNever rejects an unhandled case", () => {
    const shape = "circle" as "circle" | "square";
    if (shape === "circle") return;
    // @ts-expect-error: "square" was not handled
    assertNever(shape);
  });

  it("hasOwn narrows the key", () => {
    const config = { port: 80, host: "x" };
    const key: string = "port";
    if (hasOwn(config, key)) expectTypeOf(key).toEqualTypeOf<"port" | "host">();
  });

  it("helpers keep their types", () => {
    expectTypeOf(once(() => 1)).toEqualTypeOf<() => number>();
    expectTypeOf(tap("a", () => {})).toEqualTypeOf<string>();
    expectTypeOf(typedEntries({ a: 1, b: "x" })).toEqualTypeOf<
      Array<["a" | "b", string | number]>
    >();
  });
});

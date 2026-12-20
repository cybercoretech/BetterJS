import { describe, expectTypeOf, it } from "vitest";
import {
  freezeDeep,
  getIn,
  mergeDeep,
  omit,
  pick,
  push,
  removeAt,
  setIn,
  updateAt,
} from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

const state = { user: { name: "Ada", age: 36 }, tags: ["a"] };

describe("immutable types", () => {
  it("array helpers keep the element type and accept readonly input", () => {
    const items: readonly number[] = [1, 2];
    expectTypeOf(push(items, 3)).toEqualTypeOf<number[]>();
    expectTypeOf(removeAt(items, 0)).toEqualTypeOf<number[]>();
    expectTypeOf(updateAt(items, 0, (n) => n + 1)).toEqualTypeOf<number[]>();
    // @ts-expect-error: a string pushed onto numbers
    push(items, "3");
  });

  it("path updates return the input type", () => {
    expectTypeOf(setIn(state, ["user", "name"], "Grace")).toEqualTypeOf<typeof state>();
    expectTypeOf(freezeDeep(state)).toEqualTypeOf<typeof state>();
    expectTypeOf(getIn(state, ["user", "age"])).toEqualTypeOf<unknown>();
    expectTypeOf(getIn<number>(state, ["user", "age"])).toEqualTypeOf<number | undefined>();
  });

  it("mergeDeep takes a deep partial of the base", () => {
    expectTypeOf(mergeDeep(state, { user: { age: 37 } })).toEqualTypeOf<typeof state>();
    // @ts-expect-error: age is a number
    mergeDeep(state, { user: { age: "37" } });
  });

  it("pick and omit only take existing keys", () => {
    expectTypeOf(pick(state.user, ["name"])).toEqualTypeOf<{ name: string }>();
    expectTypeOf(omit(state.user, ["name"])).toEqualTypeOf<{ age: number }>();
    // @ts-expect-error: email is not a key
    pick(state.user, ["email"]);
  });
});

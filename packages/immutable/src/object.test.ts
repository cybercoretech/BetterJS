import { describe, expect, it } from "vitest";
import { freezeDeep, getIn, mergeDeep, omit, pick, setIn, updateIn } from "./object.js";

describe("getIn", () => {
  it("reads a nested value", () => {
    expect(getIn({ a: { b: [1, 2] } }, ["a", "b", 1])).toBe(2);
  });

  it("returns undefined for a missing path", () => {
    expect(getIn({ a: 1 }, ["a", "b", "c"])).toBeUndefined();
    expect(getIn(null, ["a"])).toBeUndefined();
  });

  it("returns the whole value for an empty path", () => {
    expect(getIn({ a: 1 }, [])).toEqual({ a: 1 });
  });
});

describe("setIn", () => {
  it("sets a nested value without mutating the input", () => {
    const input = { a: { b: 1 }, other: true };
    const out = setIn(input, ["a", "b"], 2);
    expect(out).toEqual({ a: { b: 2 }, other: true });
    expect(input.a.b).toBe(1);
  });

  it("shares untouched branches", () => {
    const input = { a: { b: 1 }, other: { keep: true } };
    const out = setIn(input, ["a", "b"], 2);
    expect(out.other).toBe(input.other);
    expect(out.a).not.toBe(input.a);
  });

  it("copies arrays along the path", () => {
    const input = [1, [2, 3]];
    const out = setIn(input, [1, 0], 20);
    expect(out).toEqual([1, [20, 3]]);
    expect(input[1]).toEqual([2, 3]);
  });

  it("replaces the whole value for an empty path", () => {
    expect(setIn({ a: 1 }, [], "new")).toBe("new");
  });

  it("creates missing steps", () => {
    expect(setIn({}, ["a", "b"], 1)).toEqual({ a: { b: 1 } });
  });
});

describe("updateIn", () => {
  it("applies an updater at a path", () => {
    const out = updateIn(
      { cart: { items: [{ qty: 1 }] } },
      ["cart", "items", 0, "qty"],
      (qty) => (qty as number) + 1,
    );
    expect(out.cart.items[0]!.qty).toBe(2);
  });

  it("updates the root for an empty path", () => {
    expect(updateIn(2, [], (n) => (n as number) * 3)).toBe(6);
  });
});

describe("mergeDeep", () => {
  it("merges nested objects", () => {
    expect(mergeDeep({ a: { x: 1, y: 2 } }, { a: { y: 3 } })).toEqual({ a: { x: 1, y: 3 } });
  });

  it("replaces arrays instead of merging them", () => {
    expect(mergeDeep({ list: [1, 2] }, { list: [3] })).toEqual({ list: [3] });
  });

  it("ignores undefined patch values", () => {
    expect(mergeDeep({ a: 1 }, { a: undefined })).toEqual({ a: 1 });
  });

  it("does not mutate the base", () => {
    const base = { a: { x: 1 } };
    mergeDeep(base, { a: { x: 2 } });
    expect(base.a.x).toBe(1);
  });
});

describe("freezeDeep", () => {
  it("freezes nested values", () => {
    const value = freezeDeep({ a: { b: [1] } });
    expect(Object.isFrozen(value)).toBe(true);
    expect(Object.isFrozen(value.a)).toBe(true);
    expect(Object.isFrozen(value.a.b)).toBe(true);
  });
});

describe("pick / omit", () => {
  it("picks the given keys", () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c"])).toEqual({ a: 1, c: 3 });
  });

  it("ignores missing keys when picking", () => {
    const value: { a?: number; b: number } = { b: 2 };
    expect(pick(value, ["a", "b"])).toEqual({ b: 2 });
  });

  it("omits the given keys", () => {
    expect(omit({ a: 1, b: 2, c: 3 }, ["b"])).toEqual({ a: 1, c: 3 });
  });
});

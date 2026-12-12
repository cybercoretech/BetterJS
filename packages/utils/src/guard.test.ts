import { describe, expect, it } from "vitest";
import { hasOwn, isDefined } from "./guard.js";

describe("isDefined", () => {
  it("rejects null and undefined", () => {
    expect(isDefined(0)).toBe(true);
    expect(isDefined("")).toBe(true);
    expect(isDefined(false)).toBe(true);
    expect(isDefined(null)).toBe(false);
    expect(isDefined(undefined)).toBe(false);
  });

  it("narrows when filtering", () => {
    const values: Array<number | null | undefined> = [1, null, 2, undefined];
    const numbers: number[] = values.filter(isDefined);
    expect(numbers).toEqual([1, 2]);
  });
});

describe("hasOwn", () => {
  it("is true for own properties", () => {
    expect(hasOwn({ a: 1 }, "a")).toBe(true);
  });

  it("is false for missing or inherited properties", () => {
    expect(hasOwn({ a: 1 }, "b")).toBe(false);
    expect(hasOwn({}, "toString")).toBe(false);
  });
});

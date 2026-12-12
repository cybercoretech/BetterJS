import { describe, expect, it } from "vitest";
import { push, removeAt, updateAt } from "./array.js";

describe("push", () => {
  it("appends without mutating", () => {
    const input = [1, 2];
    expect(push(input, 3, 4)).toEqual([1, 2, 3, 4]);
    expect(input).toEqual([1, 2]);
  });
});

describe("removeAt", () => {
  it("removes the item at an index", () => {
    expect(removeAt([1, 2, 3], 1)).toEqual([1, 3]);
  });

  it("returns an unchanged copy for out-of-range indexes", () => {
    expect(removeAt([1, 2], 5)).toEqual([1, 2]);
    expect(removeAt([1, 2], -1)).toEqual([1, 2]);
  });
});

describe("updateAt", () => {
  it("replaces one item", () => {
    expect(updateAt([1, 2, 3], 1, (n) => n * 10)).toEqual([1, 20, 3]);
  });

  it("leaves the input untouched", () => {
    const input = [1, 2];
    updateAt(input, 0, () => 9);
    expect(input).toEqual([1, 2]);
  });
});

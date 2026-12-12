import { describe, expect, it } from "vitest";
import {
  chunk,
  compact,
  maxBy,
  minBy,
  partition,
  range,
  sortBy,
  sumBy,
  uniq,
  uniqBy,
  zip,
} from "./array.js";

describe("chunk", () => {
  it("splits into groups of at most size", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("handles an empty list", () => {
    expect(chunk([], 3)).toEqual([]);
  });

  it("rejects invalid sizes", () => {
    expect(() => chunk([1], 0)).toThrow(RangeError);
    expect(() => chunk([1], 1.5)).toThrow(RangeError);
  });
});

describe("uniq / uniqBy", () => {
  it("removes duplicates, keeping order", () => {
    expect(uniq([1, 2, 1, 3, 2])).toEqual([1, 2, 3]);
  });

  it("removes duplicates by key", () => {
    const users = [
      { id: 1, name: "a" },
      { id: 2, name: "b" },
      { id: 1, name: "c" },
    ];
    expect(uniqBy(users, (u) => u.id)).toEqual([
      { id: 1, name: "a" },
      { id: 2, name: "b" },
    ]);
  });
});

describe("zip", () => {
  it("pairs by index up to the shorter length", () => {
    expect(zip([1, 2, 3], ["a", "b"])).toEqual([
      [1, "a"],
      [2, "b"],
    ]);
  });

  it("handles empty input", () => {
    expect(zip([], [1])).toEqual([]);
  });
});

describe("range", () => {
  it("counts from 0 with one argument", () => {
    expect(range(3)).toEqual([0, 1, 2]);
  });

  it("honors start, end and step", () => {
    expect(range(1, 10, 3)).toEqual([1, 4, 7]);
    expect(range(5, 0, -2)).toEqual([5, 3, 1]);
  });

  it("returns empty when the range is inverted", () => {
    expect(range(0, 5, -1)).toEqual([]);
  });

  it("rejects a zero step", () => {
    expect(() => range(0, 5, 0)).toThrow(RangeError);
  });
});

describe("compact", () => {
  it("drops null and undefined", () => {
    expect(compact([1, null, 2, undefined, 3])).toEqual([1, 2, 3]);
  });
});

describe("partition", () => {
  it("splits by predicate", () => {
    expect(partition([1, 2, 3, 4], (n) => n % 2 === 0)).toEqual([
      [2, 4],
      [1, 3],
    ]);
  });

  it("passes the index", () => {
    expect(partition(["a", "b", "c"], (_s, i) => i === 1)).toEqual([["b"], ["a", "c"]]);
  });
});

describe("sortBy", () => {
  it("sorts by a derived key without mutating the input", () => {
    const input = [3, 1, 2];
    expect(sortBy(input, (n) => n)).toEqual([1, 2, 3]);
    expect(input).toEqual([3, 1, 2]);
  });

  it("is stable for equal keys", () => {
    const items = [
      { k: 1, v: "first" },
      { k: 1, v: "second" },
    ];
    expect(sortBy(items, (i) => i.k).map((i) => i.v)).toEqual(["first", "second"]);
  });

  it("sorts strings", () => {
    expect(sortBy(["b", "a", "c"], (s) => s)).toEqual(["a", "b", "c"]);
  });
});

describe("minBy / maxBy / sumBy", () => {
  const items = [{ n: 3 }, { n: 1 }, { n: 2 }];

  it("finds the minimum and maximum", () => {
    expect(minBy(items, (i) => i.n)).toEqual({ n: 1 });
    expect(maxBy(items, (i) => i.n)).toEqual({ n: 3 });
  });

  it("returns undefined for an empty list", () => {
    expect(minBy([], (i: number) => i)).toBeUndefined();
    expect(maxBy([], (i: number) => i)).toBeUndefined();
  });

  it("sums a key", () => {
    expect(sumBy(items, (i) => i.n)).toBe(6);
    expect(sumBy([], (i: number) => i)).toBe(0);
  });
});

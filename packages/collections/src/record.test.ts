import { describe, expect, it } from "vitest";
import { countBy, groupBy, indexBy } from "./record.js";

describe("groupBy", () => {
  it("groups by key, keeping order inside groups", () => {
    const result = groupBy([1, 2, 3, 4, 5], (n) => (n % 2 === 0 ? "even" : "odd"));
    expect(result).toEqual({ odd: [1, 3, 5], even: [2, 4] });
  });

  it("passes the index", () => {
    expect(groupBy(["a", "b", "c"], (_s, i) => (i < 2 ? "first" : "rest"))).toEqual({
      first: ["a", "b"],
      rest: ["c"],
    });
  });

  it("returns an empty object for no items", () => {
    expect(groupBy([], () => "x")).toEqual({});
  });
});

describe("countBy", () => {
  it("counts items per key", () => {
    expect(countBy(["a", "b", "a", "c", "a"], (s) => s)).toEqual({ a: 3, b: 1, c: 1 });
  });

  it("handles an empty list", () => {
    expect(countBy([], () => "x")).toEqual({});
  });
});

describe("indexBy", () => {
  it("indexes by key", () => {
    const users = [
      { id: "1", name: "a" },
      { id: "2", name: "b" },
    ];
    expect(indexBy(users, (u) => u.id)).toEqual({
      "1": { id: "1", name: "a" },
      "2": { id: "2", name: "b" },
    });
  });

  it("lets the last item win on duplicate keys", () => {
    const result = indexBy(
      [
        { id: 1, v: "old" },
        { id: 1, v: "new" },
      ],
      (i) => i.id,
    );
    expect(result[1]).toEqual({ id: 1, v: "new" });
  });
});

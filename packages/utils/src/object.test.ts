import { describe, expect, it } from "vitest";
import { typedEntries } from "./object.js";

describe("typedEntries", () => {
  it("returns key/value pairs", () => {
    expect(typedEntries({ a: 1, b: 2 })).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });

  it("returns an empty list for an empty object", () => {
    expect(typedEntries({})).toEqual([]);
  });
});

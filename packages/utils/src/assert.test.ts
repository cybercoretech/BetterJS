import { describe, expect, it } from "vitest";
import { assertNever, invariant } from "./assert.js";

describe("invariant", () => {
  it("passes for truthy conditions", () => {
    expect(() => invariant(true)).not.toThrow();
    expect(() => invariant("non-empty")).not.toThrow();
  });

  it("throws for falsy conditions with the message", () => {
    expect(() => invariant(false, "boom")).toThrow("boom");
    expect(() => invariant(null)).toThrow("Invariant violated");
    expect(() => invariant(0, "zero")).toThrow("zero");
  });

  it("narrows the type", () => {
    const value: string | undefined = "x";
    invariant(value, "value is required");
    // value is string here
    expect(value.toUpperCase()).toBe("X");
  });
});

describe("assertNever", () => {
  it("throws, naming the unexpected value", () => {
    expect(() => assertNever("surprise" as never)).toThrow(/Unexpected value: surprise/);
    expect(() => assertNever("x" as never, "bad kind")).toThrow(/bad kind: x/);
  });
});

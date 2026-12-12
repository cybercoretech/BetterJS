import { describe, expect, it, vi } from "vitest";
import { identity, noop, once, tap } from "./fn.js";

describe("identity / noop", () => {
  it("identity returns its argument", () => {
    const value = { a: 1 };
    expect(identity(value)).toBe(value);
  });

  it("noop returns nothing", () => {
    expect(noop()).toBeUndefined();
  });
});

describe("once", () => {
  it("runs the function at most once", () => {
    const fn = vi.fn(() => 42);
    const wrapped = once(fn);
    expect(wrapped()).toBe(42);
    expect(wrapped()).toBe(42);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("caches undefined results too", () => {
    const fn = vi.fn(() => undefined);
    const wrapped = once(fn);
    wrapped();
    wrapped();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("tap", () => {
  it("runs the side effect and returns the value", () => {
    const seen: number[] = [];
    const out = tap(5, (n) => seen.push(n));
    expect(out).toBe(5);
    expect(seen).toEqual([5]);
  });
});

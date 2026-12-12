import { describe, expect, it } from "vitest";
import { clamp } from "./number.js";

describe("clamp", () => {
  it("keeps values inside the range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("clamps above and below", () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it("accepts equal bounds", () => {
    expect(clamp(7, 3, 3)).toBe(3);
  });

  it("rejects an inverted range", () => {
    expect(() => clamp(1, 10, 0)).toThrow(RangeError);
  });
});

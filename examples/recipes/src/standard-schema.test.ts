import { describe, expect, it } from "vitest";
import { evenNumber, parseEven, port } from "./standard-schema.js";

describe("Standard Schema both ways", () => {
  it("runs a schema from another library through fromStandard", async () => {
    expect(await parseEven(4)).toEqual({ ok: true, value: 4 });
    const result = await parseEven(3);
    expect(!result.ok && result.error.issues).toEqual([{ message: "must be even", path: [] }]);
  });

  it("the other library's schema follows the spec", () => {
    expect(evenNumber["~standard"].validate(2)).toEqual({ value: 2 });
  });

  it("a BetterJS validator is itself a Standard Schema", () => {
    expect(port["~standard"].vendor).toBe("betterjs");
    expect(port["~standard"].validate(8080)).toEqual({ value: 8080 });
    expect(port["~standard"].validate(0)).toEqual({
      issues: [{ message: "must be 1–65535", path: [] }],
    });
  });
});

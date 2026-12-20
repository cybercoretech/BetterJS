import { describe, expect, it } from "vitest";
import { checkUser } from "./validation.js";

describe("compare/validation", () => {
  it("greets a valid user", () => expect(checkUser({ name: "Ada", age: 36 })).toBe("hello Ada"));
  it("lists every message for an invalid one", () =>
    expect(checkUser({ name: 1, age: -1 })).toEqual([
      "expected string, got number",
      "must be 0 or more",
    ]));
});

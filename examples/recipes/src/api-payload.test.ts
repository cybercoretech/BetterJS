import { describe, expect, it } from "vitest";
import { handleSignup } from "./api-payload.js";

describe("handleSignup", () => {
  it("creates the user from a valid body", () => {
    expect(handleSignup({ email: "ada@example.com", age: 36, plan: "pro" })).toEqual({
      status: 201,
      body: { email: "ada@example.com", age: 36, plan: "pro" },
    });
  });

  it("answers 422 with one message per bad field", () => {
    expect(handleSignup({ email: "nope", age: 9, plan: "gold" })).toEqual({
      status: 422,
      body: {
        errors: {
          email: "must be an email address",
          age: "must be 13 or older",
          plan: 'no union variant matched (expected "free", got "gold"; expected "pro", got "gold")',
        },
      },
    });
  });

  it("rejects a body that is not an object", () => {
    expect(handleSignup("hello")).toEqual({
      status: 422,
      body: { errors: { "(body)": "expected object, got string" } },
    });
  });
});

import { describe, expect, it } from "vitest";
import { BetterJsError } from "./error.js";

describe("BetterJsError", () => {
  it("is an Error with a stable name", () => {
    const error = new BetterJsError("boom");
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(BetterJsError);
    expect(error.name).toBe("BetterJsError");
    expect(error.message).toBe("boom");
  });

  it("carries a code", () => {
    expect(new BetterJsError("x", { code: "E_TIMEOUT" }).code).toBe("E_TIMEOUT");
    expect(new BetterJsError("x").code).toBeUndefined();
  });

  it("carries a cause", () => {
    const cause = new Error("root");
    expect(new BetterJsError("wrapped", { cause }).cause).toBe(cause);
  });

  it("works as a base class", () => {
    class TimeoutError extends BetterJsError {
      constructor(ms: number) {
        super(`timed out after ${ms}ms`, { code: "E_TIMEOUT" });
        this.name = "TimeoutError";
      }
    }
    const error = new TimeoutError(500);
    expect(error).toBeInstanceOf(BetterJsError);
    expect(error.code).toBe("E_TIMEOUT");
    expect(error.message).toContain("500");
  });
});

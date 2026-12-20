import { describe, expect, it } from "vitest";
import { nextPort } from "./result.js";

describe("compare/result", () => {
  it("maps and matches a success", () => expect(nextPort("8080")).toBe("next port is 8081"));
  it("passes a failure through to the err case", () =>
    expect(nextPort("http")).toBe("not a port: http"));
});

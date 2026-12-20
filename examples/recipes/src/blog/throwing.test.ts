import { describe, expect, it } from "vitest";
import { parsePort as resultPort } from "../compare/result.js";
import { parsePort } from "./throwing.js";

describe("the post's throwing parsePort", () => {
  it("fails exactly where the Result version does, with the same message", () => {
    for (const text of ["8080", "1", "65535", "0", "65536", "http", "80.5", ""]) {
      let thrown: string | undefined;
      let value: number | undefined;
      try {
        value = parsePort(text);
      } catch (e) {
        thrown = (e as Error).message;
      }
      expect(resultPort(text)).toEqual(
        thrown === undefined ? { ok: true, value } : { ok: false, error: thrown },
      );
    }
  });
});

import { describe, expect, it } from "vitest";
import { totals } from "./collections.js";

describe("compare/collections", () => {
  it("totals per customer, biggest first", () =>
    expect(
      totals([
        { customer: "ada", total: 30 },
        { customer: "bo", total: 5 },
        { customer: "ada", total: 12 },
        { customer: "cy", total: 50 },
      ]),
    ).toEqual([
      ["cy", 50],
      ["ada", 42],
      ["bo", 5],
    ]));
});

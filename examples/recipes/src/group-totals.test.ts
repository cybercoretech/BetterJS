import { describe, expect, it } from "vitest";
import { customerReport } from "./group-totals.js";

const orders = [
  { customer: "ada", total: 30 },
  { customer: "bo", total: 5 },
  { customer: "ada", total: 12 },
  { customer: "cy", total: 50 },
  { customer: "bo", total: 7 },
];

describe("customerReport", () => {
  it("totals each customer, biggest first", () => {
    expect(customerReport(orders)).toEqual({
      rows: [
        { customer: "cy", orders: 1, total: 50 },
        { customer: "ada", orders: 2, total: 42 },
        { customer: "bo", orders: 2, total: 12 },
      ],
      biggestOrder: { customer: "cy", total: 50 },
      grandTotal: 104,
    });
  });

  it("handles no orders", () => {
    expect(customerReport([])).toEqual({ rows: [], biggestOrder: undefined, grandTotal: 0 });
  });
});

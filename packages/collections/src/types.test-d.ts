import { describe, expectTypeOf, it } from "vitest";
import {
  chunk,
  compact,
  countBy,
  groupBy,
  indexBy,
  maxBy,
  partition,
  sortBy,
  zip,
} from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

type Order = { id: number; status: "open" | "paid"; total: number };
declare const orders: readonly Order[];

describe("collections types", () => {
  it("grouping keys keep their literal types", () => {
    expectTypeOf(groupBy(orders, (o) => o.status)).toEqualTypeOf<
      Record<"open" | "paid", Order[]>
    >();
    expectTypeOf(countBy(orders, (o) => o.status)).toEqualTypeOf<Record<"open" | "paid", number>>();
    expectTypeOf(indexBy(orders, (o) => o.id)).toEqualTypeOf<Record<number, Order>>();
    // @ts-expect-error: keys must be strings, numbers or symbols
    groupBy(orders, (o) => ({ status: o.status }));
  });

  it("shapes of the results", () => {
    expectTypeOf(chunk(orders, 2)).toEqualTypeOf<Order[][]>();
    expectTypeOf(partition(orders, (o) => o.total > 10)).toEqualTypeOf<[Order[], Order[]]>();
    expectTypeOf(zip([1], ["a"])).toEqualTypeOf<Array<[number, string]>>();
    expectTypeOf(maxBy(orders, (o) => o.total)).toEqualTypeOf<Order | undefined>();
  });

  it("compact removes null and undefined from the type", () => {
    expectTypeOf(compact([1, null, undefined, 2])).toEqualTypeOf<number[]>();
  });

  it("sortBy keys must be strings or numbers", () => {
    expectTypeOf(sortBy(orders, (o) => o.total)).toEqualTypeOf<Order[]>();
    // @ts-expect-error: a boolean sort key
    sortBy(orders, (o) => o.total > 10);
  });
});

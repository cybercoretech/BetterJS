/**
 * Group and total records
 *
 * A report on raw rows: total per customer, biggest first, plus the single
 * largest order and the grand total. Each step is one small function with a
 * name that says what it does, instead of a `reduce` you have to read twice.
 */
import { groupBy, maxBy, sortBy, sumBy } from "@betterjs-dev/collections";
import { typedEntries } from "@betterjs-dev/utils";

export interface Order {
  customer: string;
  total: number;
}

export function customerReport(orders: readonly Order[]) {
  const byCustomer = groupBy(orders, (order) => order.customer);

  const rows = typedEntries(byCustomer).map(([customer, list]) => ({
    customer,
    orders: list.length,
    total: sumBy(list, (order) => order.total),
  }));

  return {
    rows: sortBy(rows, (row) => -row.total), // biggest first
    biggestOrder: maxBy(orders, (order) => order.total),
    grandTotal: sumBy(orders, (order) => order.total),
  };
}

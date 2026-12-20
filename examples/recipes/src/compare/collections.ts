import { groupBy, sortBy, sumBy } from "@betterjs-dev/collections";
import { typedEntries } from "@betterjs-dev/utils";

export interface Order {
  customer: string;
  total: number;
}

export function totals(orders: readonly Order[]) {
  const groups = groupBy(orders, (o) => o.customer);
  const rows = typedEntries(groups).map(
    ([customer, list]) => [customer, sumBy(list, (o) => o.total)] as const,
  );
  return sortBy(rows, ([, total]) => -total); // biggest first
}

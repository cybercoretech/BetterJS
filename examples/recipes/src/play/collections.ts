/**
 * Count, chunk and split arrays
 */
import { chunk, countBy, partition } from "@betterjs-dev/collections";

const orders = [{ customer: "ada" }, { customer: "bo" }, { customer: "ada" }];

console.log(countBy(orders, (o) => o.customer));
console.log(chunk([1, 2, 3, 4, 5], 2));
console.log(partition([1, 2, 3, 4, 5], (n) => n % 2 === 0));

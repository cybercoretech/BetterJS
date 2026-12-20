/**
 * Work out a monthly renewal date
 *
 * A subscription renews on the same day each month. Adding one month at a
 * time drifts (Jan 31 becomes Feb 28, then Mar 28), so this counts whole
 * months from the start date instead. `parseIso` returns a `Result`, so a date
 * it can't read is a value to handle, not an `Invalid Date` that turns up
 * three functions later.
 */
import {
  addMonths,
  daysBetween,
  formatDate,
  isWeekend,
  parseIso,
  startOfDay,
} from "@betterjs-dev/datetime";
import { map, type Result } from "@betterjs-dev/result";

export function renewalNotice(startedAt: string, today = new Date()): Result<string, Error> {
  return map(parseIso(startedAt), (start) => {
    let months = 1;
    let renewal = addMonths(start, months);
    while (renewal <= today) renewal = addMonths(start, ++months);

    const days = daysBetween(startOfDay(today), startOfDay(renewal));
    const weekend = isWeekend(renewal) ? " (a weekend)" : "";
    return `Renews ${formatDate(renewal, "DD/MM/YYYY")}, in ${days} days${weekend}.`;
  });
}

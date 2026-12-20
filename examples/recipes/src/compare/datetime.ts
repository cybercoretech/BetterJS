import { daysBetween, formatDate, parseIso, startOfDay } from "@betterjs-dev/datetime";
import { map } from "@betterjs-dev/result";

// parseIso returns a Result: a string it can't read is an err, not an Invalid Date.
export const countdown = (iso: string, today: Date) =>
  map(parseIso(iso), (date) => {
    const days = daysBetween(startOfDay(today), startOfDay(date));
    return `${formatDate(date, "DD/MM/YYYY")} is in ${days} days`;
  });

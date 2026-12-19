import { err, ok, type Result } from "@betterjs-dev/result";

/**
 * Whether `date` holds a real moment (not `Invalid Date`).
 */
export function isValid(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

/**
 * Parses an ISO 8601 string such as `"2026-12-11"` or
 * `"2026-12-11T09:05:07Z"`.
 *
 * Returns a `Result` instead of throwing, so callers can decide what an
 * invalid date means.
 *
 * @example
 * const result = parseIso("2026-12-11");
 * if (result.ok) use(result.value);
 */
export function parseIso(input: string): Result<Date, Error> {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return err(new Error(`invalid date: ${JSON.stringify(input)}`));
  }
  return ok(date);
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

/**
 * Formats a date with a token pattern, in local time.
 *
 * Tokens: `YYYY` year, `MM` month, `DD` day, `HH` hours, `mm` minutes,
 * `ss` seconds. Defaults to `"YYYY-MM-DD HH:mm:ss"`.
 *
 * @example
 * formatDate(new Date(2026, 11, 11, 9, 5, 7)); // "2026-12-11 09:05:07"
 * formatDate(date, "DD/MM/YYYY"); // "11/12/2026"
 */
export function formatDate(date: Date, pattern = "YYYY-MM-DD HH:mm:ss"): string {
  return pattern
    .replace("YYYY", String(date.getFullYear()))
    .replace("MM", pad(date.getMonth() + 1))
    .replace("DD", pad(date.getDate()))
    .replace("HH", pad(date.getHours()))
    .replace("mm", pad(date.getMinutes()))
    .replace("ss", pad(date.getSeconds()));
}

/**
 * A copy of `date` shifted by `days` days.
 */
export function addDays(date: Date, days: number): Date {
  const out = new Date(date.getTime());
  out.setDate(out.getDate() + days);
  return out;
}

/**
 * A copy of `date` shifted by `months` months, clamped to the last day of the
 * target month (Jan 31 + 1 month is Feb 28 or 29).
 */
export function addMonths(date: Date, months: number): Date {
  const out = new Date(date.getTime());
  const day = out.getDate();
  out.setDate(1);
  out.setMonth(out.getMonth() + months);
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate();
  out.setDate(Math.min(day, lastDay));
  return out;
}

/**
 * Midnight at the start of `date`'s day, in local time.
 */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * The first moment of `date`'s month, in local time.
 */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Whether two dates fall on the same local calendar day.
 */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Whole calendar days from `a` to `b` (negative if `b` is earlier).
 *
 * @example
 * daysBetween(new Date(2026, 0, 1), new Date(2026, 0, 3)); // 2
 */
export function daysBetween(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Whether `date` is a Saturday or Sunday, in local time.
 */
export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/**
 * Seconds since the Unix epoch.
 */
export function toUnixSeconds(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

/**
 * A date from seconds since the Unix epoch.
 */
export function fromUnixSeconds(seconds: number): Date {
  return new Date(seconds * 1000);
}

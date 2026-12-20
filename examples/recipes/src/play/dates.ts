/**
 * Dates without surprises
 */
import { addMonths, formatDate, formatDuration, parseIso } from "@betterjs-dev/datetime";

// Jan 31 + 1 month clamps to the end of February instead of spilling into March.
console.log(formatDate(addMonths(new Date(2026, 0, 31), 1), "YYYY-MM-DD"));
console.log(formatDuration(3_723_000));

// A string it can't read is an err, not an Invalid Date.
console.log(parseIso("next tuesday").ok);

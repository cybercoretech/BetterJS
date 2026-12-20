import { describe, expectTypeOf, it } from "vitest";
import type { Result } from "@betterjs-dev/result";
import { addMonths, daysBetween, formatDate, parseIso } from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

describe("datetime types", () => {
  it("parsing returns a Result instead of an Invalid Date", () => {
    expectTypeOf(parseIso("2026-01-02")).toEqualTypeOf<Result<Date, Error>>();
    const parsed = parseIso("2026-01-02");
    // @ts-expect-error: check ok before reading the date
    void parsed.value.getTime();
  });

  it("date math takes and returns Dates", () => {
    expectTypeOf(addMonths(new Date(), 1)).toEqualTypeOf<Date>();
    expectTypeOf(daysBetween).parameters.toEqualTypeOf<[Date, Date]>();
    expectTypeOf(formatDate(new Date(), "YYYY-MM-DD")).toEqualTypeOf<string>();
    // @ts-expect-error: strings are not Dates
    addMonths("2026-01-31", 1);
  });
});

import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysBetween,
  formatDate,
  fromUnixSeconds,
  isSameDay,
  isValid,
  isWeekend,
  parseIso,
  startOfDay,
  startOfMonth,
  toUnixSeconds,
} from "./date.js";

describe("isValid", () => {
  it("distinguishes real dates from Invalid Date", () => {
    expect(isValid(new Date())).toBe(true);
    expect(isValid(new Date("nope"))).toBe(false);
  });

  it("parses valid ISO strings", () => {
    const result = parseIso("2026-12-11");
    expect(result.ok).toBe(true);
    if (result.ok) expect(isValid(result.value)).toBe(true);
  });

  it("returns an error for invalid strings", () => {
    const result = parseIso("not a date");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(Error);
  });
});

describe("formatDate", () => {
  it("formats with the default pattern", () => {
    expect(formatDate(new Date(2026, 11, 11, 9, 5, 7))).toBe("2026-12-11 09:05:07");
  });

  it("formats a custom pattern", () => {
    expect(formatDate(new Date(2026, 0, 2, 23, 59, 0), "DD/MM/YYYY HH:mm")).toBe(
      "02/01/2026 23:59",
    );
  });
});

describe("addDays / addMonths", () => {
  it("adds days without mutating the input", () => {
    const input = new Date(2026, 0, 30);
    const out = addDays(input, 3);
    expect(out.getDate()).toBe(2);
    expect(out.getMonth()).toBe(1);
    expect(input.getDate()).toBe(30);
  });

  it("clamps months to the last day of the target month", () => {
    expect(formatDate(addMonths(new Date(2026, 0, 31), 1), "YYYY-MM-DD")).toBe("2026-02-28");
    expect(formatDate(addMonths(new Date(2024, 0, 31), 1), "YYYY-MM-DD")).toBe("2024-02-29");
  });

  it("handles negative shifts", () => {
    expect(formatDate(addMonths(new Date(2026, 0, 15), -1), "YYYY-MM-DD")).toBe("2025-12-15");
  });
});

describe("startOfDay / startOfMonth", () => {
  it("truncates to midnight", () => {
    const out = startOfDay(new Date(2026, 5, 7, 13, 30));
    expect(formatDate(out, "YYYY-MM-DD HH:mm:ss")).toBe("2026-06-07 00:00:00");
  });

  it("truncates to the first of the month", () => {
    expect(formatDate(startOfMonth(new Date(2026, 5, 7)), "YYYY-MM-DD")).toBe("2026-06-01");
  });
});

describe("isSameDay / daysBetween", () => {
  it("compares calendar days", () => {
    expect(isSameDay(new Date(2026, 5, 7, 1), new Date(2026, 5, 7, 23))).toBe(true);
    expect(isSameDay(new Date(2026, 5, 7), new Date(2026, 5, 8))).toBe(false);
  });

  it("counts whole days", () => {
    expect(daysBetween(new Date(2026, 0, 1), new Date(2026, 0, 3))).toBe(2);
    expect(daysBetween(new Date(2026, 0, 3), new Date(2026, 0, 1))).toBe(-2);
  });
});

describe("isWeekend", () => {
  it("is true on Saturday and Sunday", () => {
    expect(isWeekend(new Date(2026, 11, 12))).toBe(true); // Saturday
    expect(isWeekend(new Date(2026, 11, 13))).toBe(true); // Sunday
    expect(isWeekend(new Date(2026, 11, 14))).toBe(false); // Monday
  });
});

describe("unix seconds", () => {
  it("round-trips", () => {
    const date = new Date(2026, 5, 1, 12);
    expect(fromUnixSeconds(toUnixSeconds(date)).getTime()).toBe(
      Math.floor(date.getTime() / 1000) * 1000,
    );
  });
});

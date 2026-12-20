import { describe, expect, it } from "vitest";
import { renewalNotice } from "./dates.js";

// Local times at noon, so the result is the same in every time zone.
const today = new Date(2026, 0, 20, 12);

describe("renewalNotice", () => {
  it("describes the next renewal", () => {
    expect(renewalNotice("2025-11-05T12:00:00", today)).toEqual({
      ok: true,
      value: "Renews 05/02/2026, in 16 days.",
    });
  });

  it("notices a renewal that falls on a weekend", () => {
    expect(renewalNotice("2025-12-07T12:00:00", today)).toEqual({
      ok: true,
      value: "Renews 07/02/2026, in 18 days (a weekend).",
    });
  });

  it("rejects a date it cannot read", () => {
    const result = renewalNotice("next tuesday", today);
    expect(result.ok).toBe(false);
  });
});

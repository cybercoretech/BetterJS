import { describe, expect, it } from "vitest";
import { countdown } from "./datetime.js";

const today = new Date(2026, 0, 20, 12);

describe("compare/datetime", () => {
  it("formats and counts calendar days", () =>
    expect(countdown("2026-02-05T09:00:00", today)).toEqual({
      ok: true,
      value: "05/02/2026 is in 16 days",
    }));
  it("returns err for a string it cannot read", () =>
    expect(countdown("soon", today).ok).toBe(false));
});

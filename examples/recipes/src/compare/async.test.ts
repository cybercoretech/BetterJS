import { describe, expect, it } from "vitest";
import { getWithRetry, loadAll } from "./async.js";

describe("compare/async", () => {
  it("makes 3 attempts in total and returns a Result", async () => {
    let calls = 0;
    const flaky = async () => {
      calls++;
      if (calls < 3) throw new Error("503");
      return "body";
    };
    expect(await getWithRetry(flaky)).toEqual({ ok: true, value: "body" });
    expect(calls).toBe(3);
  });

  it("stops after the third failure", async () => {
    let calls = 0;
    const result = await getWithRetry(async () => {
      calls++;
      throw new Error("down");
    });
    expect(result.ok).toBe(false);
    expect(calls).toBe(3);
  });

  it("keeps input order with at most 5 running", async () => {
    let running = 0;
    let peak = 0;
    const load = async (url: string) => {
      peak = Math.max(peak, ++running);
      await new Promise((r) => setTimeout(r, 2));
      running--;
      return url.toUpperCase();
    };
    const urls = Array.from({ length: 12 }, (_, i) => `u${i}`);
    expect(await loadAll(urls, load)).toEqual(urls.map((u) => u.toUpperCase()));
    expect(peak).toBe(5);
  });
});

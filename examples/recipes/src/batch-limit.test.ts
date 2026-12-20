import { describe, expect, it } from "vitest";
import { processAll } from "./batch-limit.js";

describe("processAll", () => {
  it("never runs more than the limit at once and keeps every failure", async () => {
    let running = 0;
    let peak = 0;
    const work = async (id: number) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 2));
      running--;
      if (id % 4 === 0) throw new Error(`item ${id} is broken`);
      return id * 10;
    };

    const ids = Array.from({ length: 20 }, (_, i) => i + 1);
    const report = await processAll(ids, work, 5);

    expect(peak).toBe(5);
    expect(report.done).toEqual(ids.filter((id) => id % 4 !== 0).map((id) => id * 10));
    expect(report.failed).toEqual([
      { id: 4, reason: "item 4 is broken" },
      { id: 8, reason: "item 8 is broken" },
      { id: 12, reason: "item 12 is broken" },
      { id: 16, reason: "item 16 is broken" },
      { id: 20, reason: "item 20 is broken" },
    ]);
  });
});

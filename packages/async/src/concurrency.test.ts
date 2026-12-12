import { describe, expect, it } from "vitest";
import { createSemaphore, mapLimit } from "./concurrency.js";
import { sleep } from "./sleep.js";

describe("createSemaphore", () => {
  it("rejects invalid limits", () => {
    expect(() => createSemaphore(0)).toThrow(RangeError);
    expect(() => createSemaphore(1.5)).toThrow(RangeError);
  });

  it("never runs more than the limit at once", async () => {
    const semaphore = createSemaphore(2);
    let running = 0;
    let peak = 0;

    await Promise.all(
      Array.from({ length: 6 }, () =>
        semaphore.run(async () => {
          running++;
          peak = Math.max(peak, running);
          await sleep(10);
          running--;
        }),
      ),
    );

    expect(peak).toBeLessThanOrEqual(2);
    expect(peak).toBe(2);
  });

  it("releases the slot when the task throws", async () => {
    const semaphore = createSemaphore(1);
    await expect(semaphore.run(async () => Promise.reject(new Error("boom")))).rejects.toThrow(
      "boom",
    );
    // The slot is free again, so this resolves instead of hanging.
    await expect(semaphore.run(async () => "after")).resolves.toBe("after");
  });

  it("ignores a second release", async () => {
    const semaphore = createSemaphore(1);
    const release = await semaphore.acquire();
    release();
    release();
    const second = await semaphore.acquire();
    second();
    expect(semaphore.size).toBe(1);
  });
});

describe("mapLimit", () => {
  it("maps every item, keeping order", async () => {
    const result = await mapLimit([1, 2, 3, 4, 5], 2, async (n) => {
      await sleep(1);
      return n * 10;
    });
    expect(result).toEqual([10, 20, 30, 40, 50]);
  });

  it("passes the index", async () => {
    const result = await mapLimit(["a", "b", "c"], 2, async (_item, index) => index);
    expect(result).toEqual([0, 1, 2]);
  });

  it("never exceeds the limit", async () => {
    let running = 0;
    let peak = 0;
    await mapLimit(
      Array.from({ length: 9 }, (_, i) => i),
      3,
      async () => {
        running++;
        peak = Math.max(peak, running);
        await sleep(5);
        running--;
      },
    );
    expect(peak).toBeLessThanOrEqual(3);
  });

  it("rejects on the first failure", async () => {
    await expect(
      mapLimit([1, 2, 3], 2, async (n) => {
        if (n === 2) throw new Error("bad");
        return n;
      }),
    ).rejects.toThrow("bad");
  });

  it("handles an empty list", async () => {
    await expect(mapLimit([], 4, async () => 0)).resolves.toEqual([]);
  });

  it("rejects invalid limits", async () => {
    await expect(mapLimit([1], 0, async () => 1)).rejects.toThrow(RangeError);
  });
});

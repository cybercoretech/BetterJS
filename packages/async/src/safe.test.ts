import { describe, expect, expectTypeOf, it } from "vitest";
import type { Result } from "@betterjs-dev/result";
import { safeMapLimit, safeRetry, safeWithTimeout, TimeoutError } from "./index.js";

const never = new Promise<never>(() => {});

describe("safeRetry", () => {
  it("returns ok with the value once an attempt succeeds", async () => {
    let calls = 0;
    const result = await safeRetry(
      async () => {
        calls++;
        if (calls < 3) throw new Error(`fail ${calls}`);
        return "done";
      },
      { attempts: 3, delay: 0 },
    );
    expect(result).toEqual({ ok: true, value: "done" });
    expect(calls).toBe(3);
  });

  it("returns err with the last error when every attempt fails", async () => {
    let calls = 0;
    const result = await safeRetry(
      async () => {
        calls++;
        throw new Error(`fail ${calls}`);
      },
      { attempts: 2, delay: 0 },
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && (result.error as Error).message).toBe("fail 2");
  });

  it("returns err instead of throwing for invalid options", async () => {
    const result = await safeRetry(async () => 1, { attempts: 0 });
    expect(!result.ok && result.error).toBeInstanceOf(RangeError);
  });

  it("is typed as a Result", () => {
    expectTypeOf(safeRetry(async () => 1)).resolves.toEqualTypeOf<Result<number, unknown>>();
  });
});

describe("safeWithTimeout", () => {
  it("returns ok when the input settles in time", async () => {
    expect(await safeWithTimeout(Promise.resolve("fast"), 50)).toEqual({ ok: true, value: "fast" });
  });

  it("returns err(TimeoutError) when time runs out", async () => {
    const result = await safeWithTimeout(never, 5);
    expect(!result.ok && result.error).toBeInstanceOf(TimeoutError);
  });

  it("returns err with the rejection reason when the input rejects", async () => {
    const reason = new Error("boom");
    expect(await safeWithTimeout(Promise.reject(reason), 50)).toEqual({ ok: false, error: reason });
  });

  it("returns err with the abort reason when the signal aborts", async () => {
    const controller = new AbortController();
    const pending = safeWithTimeout(never, 1000, { signal: controller.signal });
    controller.abort("stop");
    expect(await pending).toEqual({ ok: false, error: "stop" });
  });

  it("returns err instead of throwing for an invalid timeout", async () => {
    const result = await safeWithTimeout(Promise.resolve(1), -1);
    expect(!result.ok && result.error).toBeInstanceOf(RangeError);
  });
});

describe("safeMapLimit", () => {
  it("returns ok with results in input order", async () => {
    const result = await safeMapLimit([30, 10, 20], 2, async (ms, index) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      return index;
    });
    expect(result).toEqual({ ok: true, value: [0, 1, 2] });
  });

  it("returns err with the first error", async () => {
    const result = await safeMapLimit([1, 2, 3], 1, async (n) => {
      if (n === 2) throw new Error("two");
      return n;
    });
    expect(!result.ok && (result.error as Error).message).toBe("two");
  });

  it("returns err instead of throwing for an invalid limit", async () => {
    const result = await safeMapLimit([1], 0, async (n) => n);
    expect(!result.ok && result.error).toBeInstanceOf(RangeError);
  });

  it("is typed as a Result of an array", () => {
    expectTypeOf(safeMapLimit(["a"], 1, async (s) => s.length)).resolves.toEqualTypeOf<
      Result<number[], unknown>
    >();
  });
});

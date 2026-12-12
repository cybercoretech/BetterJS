import { describe, expect, it, vi } from "vitest";
import { retry } from "./retry.js";

describe("retry", () => {
  it("returns the first success without waiting", async () => {
    const fn = vi.fn().mockResolvedValue("ok");
    await expect(retry(fn, { delay: 0 })).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries until success and passes the attempt number", async () => {
    const fn = vi
      .fn<(attempt: number) => Promise<string>>()
      .mockRejectedValueOnce(new Error("1"))
      .mockRejectedValueOnce(new Error("2"))
      .mockResolvedValue("done");

    await expect(retry(fn, { attempts: 5, delay: 0 })).resolves.toBe("done");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(fn.mock.calls.map(([attempt]) => attempt)).toEqual([1, 2, 3]);
  });

  it("rethrows the last error when attempts run out", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("always"));
    await expect(retry(fn, { attempts: 3, delay: 0 })).rejects.toThrow("always");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("stops when shouldRetry returns false", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("fatal"));
    await expect(retry(fn, { attempts: 5, delay: 0, shouldRetry: () => false })).rejects.toThrow(
      "fatal",
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("rejects when aborted during a delay", async () => {
    const controller = new AbortController();
    const fn = vi.fn().mockRejectedValue(new Error("x"));
    const pending = retry(fn, { attempts: 5, delay: 500, signal: controller.signal });
    controller.abort(new Error("stop"));
    await expect(pending).rejects.toThrow("stop");
  });

  it("rejects invalid attempts", async () => {
    await expect(retry(async () => 1, { attempts: 0 })).rejects.toThrow(RangeError);
  });
});

import { describe, expect, it } from "vitest";
import { TimeoutError, withTimeout } from "./timeout.js";
import { sleep } from "./sleep.js";

describe("withTimeout", () => {
  it("passes through a fast result", async () => {
    await expect(withTimeout(Promise.resolve("ok"), 100)).resolves.toBe("ok");
  });

  it("passes through a fast rejection", async () => {
    await expect(withTimeout(Promise.reject(new Error("boom")), 100)).rejects.toThrow("boom");
  });

  it("rejects with TimeoutError when the input is too slow", async () => {
    const slow = sleep(200).then(() => "late");
    await expect(withTimeout(slow, 10)).rejects.toBeInstanceOf(TimeoutError);
  });

  it("exposes the timeout in the error", async () => {
    const error = await withTimeout(sleep(200), 5).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TimeoutError);
    expect((error as TimeoutError).ms).toBe(5);
  });

  it("rejects when aborted", async () => {
    const controller = new AbortController();
    const pending = withTimeout(sleep(200), 1000, { signal: controller.signal });
    controller.abort(new Error("stop"));
    await expect(pending).rejects.toThrow("stop");
  });

  it("rejects an already-aborted signal", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      withTimeout(Promise.resolve(1), 100, { signal: controller.signal }),
    ).rejects.toThrow();
  });

  it("rejects invalid timeouts", () => {
    expect(() => withTimeout(Promise.resolve(1), -1)).toThrow(RangeError);
  });
});

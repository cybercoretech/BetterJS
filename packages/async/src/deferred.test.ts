import { describe, expect, it } from "vitest";
import { deferred } from "./deferred.js";

describe("deferred", () => {
  it("resolves from the outside", async () => {
    const d = deferred<number>();
    d.resolve(42);
    await expect(d.promise).resolves.toBe(42);
  });

  it("rejects from the outside", async () => {
    const d = deferred<number>();
    d.reject(new Error("boom"));
    await expect(d.promise).rejects.toThrow("boom");
  });

  it("settles only once", async () => {
    const d = deferred<string>();
    d.resolve("first");
    d.resolve("second");
    await expect(d.promise).resolves.toBe("first");
  });
});

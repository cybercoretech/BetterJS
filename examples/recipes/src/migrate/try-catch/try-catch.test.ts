import { describe, expect, it } from "vitest";
import * as before1 from "./1-throwing-function.before.js";
import * as after1 from "./1-throwing-function.after.js";
import * as before2 from "./2-callers.before.js";
import * as after2 from "./2-callers.after.js";
import * as before3 from "./3-async.before.js";
import * as after3 from "./3-async.after.js";
import * as before4 from "./4-many-items.before.js";
import * as after4 from "./4-many-items.after.js";

// Each step of the guide: the "before" (try/catch) and "after" (Result)
// versions must behave the same on the same inputs.

const inputs = ['{"port": 8080}', '{"port": "80"}', "{port: 80}", '{"port": 70000}'];

describe("1 · a function that throws", () => {
  it("returns the same config, or the same message as an err", () => {
    for (const text of inputs) {
      let thrown: string | undefined;
      let value: unknown;
      try {
        value = before1.parseConfig(text);
      } catch (e) {
        thrown = (e as Error).message;
      }
      expect(after1.parseConfig(text)).toEqual(
        thrown === undefined ? { ok: true, value } : { ok: false, error: thrown },
      );
    }
  });

  it("names the problem", () => {
    expect(after1.parseConfig("{port: 80}")).toEqual({
      ok: false,
      error: "config is not valid JSON",
    });
    expect(after1.parseConfig('{"port": 70000}')).toEqual({
      ok: false,
      error: "port must be a whole number from 1 to 65535",
    });
  });
});

describe("2 · callers", () => {
  it("print the same line", () => {
    for (const text of inputs)
      expect(after2.describeConfig(text)).toBe(before2.describeConfig(text));
    expect(after2.describeConfig('{"port": 8080}')).toBe("listening on 8080");
  });
});

describe("3 · async code", () => {
  const flaky = (failures: number, value = "ada") => {
    let calls = 0;
    return async () => {
      calls++;
      if (calls <= failures) throw new Error(`attempt ${calls} failed`);
      return value;
    };
  };
  const never = () => new Promise<string>(() => {});

  it("retry until it works", async () => {
    expect(await after3.loadName(flaky(2))).toEqual({ ok: true, value: "ada" });
    expect(await before3.loadName(flaky(2))).toBe("ada");
  });

  it("give up after three attempts with the last error", async () => {
    const r = await after3.loadName(flaky(5));
    expect(r.ok).toBe(false);
    await expect(before3.loadName(flaky(5))).rejects.toThrow("attempt 3 failed");
    if (!r.ok) expect((r.error as Error).message).toBe("attempt 3 failed");
  });

  it("time out a slow attempt", async () => {
    const r = await after3.loadName(never, { timeoutMs: 20 });
    expect(r.ok).toBe(false);
    await expect(before3.loadName(never, { timeoutMs: 20 })).rejects.toThrow(/timed out/i);
  });
});

describe("4 · many items", () => {
  const texts = ['{"port": 1}', "nope", '{"port": 2}', '{"port": 0}'];

  it("collect the good ones and every problem", () => {
    expect(after4.parseAll(texts)).toEqual(before4.parseAll(texts));
    expect(after4.parseAll(texts)).toEqual({
      ports: [1, 2],
      problems: ["#2: config is not valid JSON", "#4: port must be a whole number from 1 to 65535"],
    });
  });

  it("or stop at the first problem", () => {
    expect(after4.parseAllOrNothing(texts)).toEqual({
      ok: false,
      error: "config is not valid JSON",
    });
    expect(after4.parseAllOrNothing(['{"port": 1}', '{"port": 2}'])).toEqual({
      ok: true,
      value: [{ port: 1 }, { port: 2 }],
    });
  });
});

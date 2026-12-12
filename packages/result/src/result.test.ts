import { describe, expect, it } from "vitest";
import {
  all,
  andThen,
  err,
  expect as expectResult,
  fromPromise,
  isErr,
  isOk,
  map,
  mapErr,
  match,
  ok,
  tryCatch,
  unwrap,
  unwrapOr,
  type Result,
} from "./index.js";

describe("constructors", () => {
  it("ok wraps a value", () => {
    expect(ok(42)).toEqual({ ok: true, value: 42 });
  });

  it("err wraps an error", () => {
    expect(err("bad")).toEqual({ ok: false, error: "bad" });
  });
});

describe("isOk / isErr", () => {
  it("discriminates a success", () => {
    const r = ok(1);
    expect(isOk(r)).toBe(true);
    expect(isErr(r)).toBe(false);
  });

  it("discriminates a failure", () => {
    const r = err("x");
    expect(isOk(r)).toBe(false);
    expect(isErr(r)).toBe(true);
  });

  it("narrows the type", () => {
    const r: Result<number, string> = ok(7);
    if (isOk(r)) {
      // r.value is number here
      expect(r.value + 1).toBe(8);
    } else {
      throw new Error("expected ok");
    }
  });
});

describe("map", () => {
  it("transforms a success", () => {
    expect(map(ok(2), (n) => n * 10)).toEqual(ok(20));
  });

  it("leaves a failure untouched and does not call fn", () => {
    let called = false;
    const r = map(err("bad"), () => {
      called = true;
      return 0;
    });
    expect(r).toEqual(err("bad"));
    expect(called).toBe(false);
  });
});

describe("mapErr", () => {
  it("transforms an error", () => {
    expect(mapErr(err("bad"), (e) => e.length)).toEqual(err(3));
  });

  it("leaves a success untouched", () => {
    expect(mapErr(ok(1), () => 0)).toEqual(ok(1));
  });
});

describe("andThen", () => {
  it("chains on success", () => {
    const safeDivide = (n: number) => (n === 0 ? err("divide by zero") : ok(10 / n));
    expect(andThen(ok(2), safeDivide)).toEqual(ok(5));
  });

  it("short-circuits on failure", () => {
    let called = false;
    const r = andThen(err("first"), () => {
      called = true;
      return ok(0);
    });
    expect(r).toEqual(err("first"));
    expect(called).toBe(false);
  });
});

describe("unwrapOr / unwrap / expect", () => {
  it("unwrapOr returns the value or fallback", () => {
    expect(unwrapOr(ok(1), 0)).toBe(1);
    expect(unwrapOr(err("x"), 0)).toBe(0);
  });

  it("unwrap returns the value", () => {
    expect(unwrap(ok("hi"))).toBe("hi");
  });

  it("unwrap throws the error", () => {
    const error = new Error("boom");
    expect(() => unwrap(err(error))).toThrow(error);
  });

  it("expect throws a labelled error", () => {
    expect(() => expectResult(err("x"), "failed to load")).toThrow(/failed to load: x/);
    expect(expectResult(ok(5), "nope")).toBe(5);
  });
});

describe("match", () => {
  it("folds both cases", () => {
    const cases = { ok: (v: number) => `got ${v}`, err: (e: string) => `failed: ${e}` };
    expect(match(ok(1), cases)).toBe("got 1");
    expect(match(err("x"), cases)).toBe("failed: x");
  });
});

describe("tryCatch", () => {
  it("captures a success", () => {
    expect(tryCatch(() => 1 + 1)).toEqual(ok(2));
  });

  it("captures a thrown error", () => {
    const r = tryCatch(() => JSON.parse("{"));
    expect(r.ok).toBe(false);
  });
});

describe("fromPromise", () => {
  it("captures a resolved promise", async () => {
    expect(await fromPromise(Promise.resolve(3))).toEqual(ok(3));
  });

  it("captures a rejected promise", async () => {
    const r = await fromPromise(Promise.reject(new Error("no")));
    expect(r.ok).toBe(false);
  });
});

describe("all", () => {
  it("combines successes", () => {
    expect(all([ok(1), ok(2), ok(3)])).toEqual(ok([1, 2, 3]));
  });

  it("returns the first failure", () => {
    expect(all([ok(1), err("x"), err("y")])).toEqual(err("x"));
  });

  it("handles an empty list", () => {
    expect(all([])).toEqual(ok([]));
  });
});

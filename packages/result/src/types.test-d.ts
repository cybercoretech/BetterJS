import { describe, expectTypeOf, it } from "vitest";
import {
  all,
  andThen,
  err,
  fromPromise,
  isErr,
  isOk,
  map,
  mapErr,
  match,
  ok,
  tryCatch,
  unwrapOr,
  type Err,
  type Ok,
  type Result,
} from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

declare const parsed: Result<number, string>;

describe("Result types", () => {
  it("ok and err build the two sides", () => {
    expectTypeOf(ok(1)).toEqualTypeOf<Ok<number>>();
    expectTypeOf(err(new Error("bad"))).toEqualTypeOf<Err<Error>>();
    expectTypeOf(ok(1)).toMatchTypeOf<Result<number, never>>();
  });

  it("err keeps a literal error, so error codes can be checked", () => {
    expectTypeOf(err("not-found")).toEqualTypeOf<Err<"not-found">>();
    expectTypeOf(err(404)).toEqualTypeOf<Err<404>>();
    const find = (id: number) => (id > 0 ? ok(id) : err("not-found"));
    expectTypeOf(find).returns.toEqualTypeOf<Ok<number> | Err<"not-found">>();
    // still assignable where a wider error is expected
    const wide: Result<number, string> = find(1);
    void wide;
  });

  it("err still takes unknown and generic errors", () => {
    const fromCatch = (e: unknown) => err(e);
    expectTypeOf(fromCatch).returns.toEqualTypeOf<Err<unknown>>();
    const pass = <F>(e: F) => err(e);
    expectTypeOf(pass("x")).toEqualTypeOf<Err<string>>();
  });

  it("err does not make object errors read-only", () => {
    expectTypeOf(err({ code: "x", list: [1] })).toEqualTypeOf<
      Err<{ code: string; list: number[] }>
    >();
  });

  it("the error type defaults to Error", () => {
    expectTypeOf<Result<number>>().toEqualTypeOf<Ok<number> | Err<Error>>();
  });

  it("checks narrow to one side", () => {
    if (isOk(parsed)) expectTypeOf(parsed.value).toEqualTypeOf<number>();
    if (isErr(parsed)) expectTypeOf(parsed.error).toEqualTypeOf<string>();
    if (parsed.ok) expectTypeOf(parsed).toEqualTypeOf<Ok<number>>();
    else expectTypeOf(parsed).toEqualTypeOf<Err<string>>();
  });

  it("the value is only reachable after a check", () => {
    // @ts-expect-error: value does not exist on Err
    void parsed.value;
    // @ts-expect-error: a Result is read-only
    parsed.ok = true;
  });

  it("map, mapErr and andThen infer the new types", () => {
    expectTypeOf(map(parsed, (n) => n.toFixed())).toEqualTypeOf<Result<string, string>>();
    expectTypeOf(mapErr(parsed, (e) => new Error(e))).toEqualTypeOf<Result<number, Error>>();
    expectTypeOf(andThen(parsed, (n) => (n > 0 ? ok(n > 1) : err("negative")))).toEqualTypeOf<
      Result<boolean, string>
    >();
  });

  it("andThen keeps one error type", () => {
    // @ts-expect-error: the callback's error type must match the input's
    andThen(parsed, () => err(404));
  });

  it("match returns what both cases return", () => {
    expectTypeOf(match(parsed, { ok: (n) => n * 2, err: (e) => e.length })).toEqualTypeOf<number>();
    // @ts-expect-error: both cases are required
    match(parsed, { ok: (n) => n });
  });

  it("unwrapOr's fallback must have the value type", () => {
    expectTypeOf(unwrapOr(parsed, 0)).toEqualTypeOf<number>();
    // @ts-expect-error: a string fallback for a number value
    unwrapOr(parsed, "zero");
  });

  it("all, tryCatch and fromPromise", () => {
    expectTypeOf(all([parsed, parsed])).toEqualTypeOf<Result<number[], string>>();
    expectTypeOf(tryCatch(() => JSON.parse("{}") as { a: 1 })).toEqualTypeOf<
      Result<{ a: 1 }, unknown>
    >();
    expectTypeOf(fromPromise(Promise.resolve("x"))).resolves.toEqualTypeOf<
      Result<string, unknown>
    >();
  });
});

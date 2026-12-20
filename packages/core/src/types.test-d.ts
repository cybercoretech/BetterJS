import { describe, expectTypeOf, it } from "vitest";
import { BetterJsError, createEmitter, type Emitter } from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

type Saved = { id: string; at: Date };

describe("core types", () => {
  it("an emitter's listeners and emit share one event type", () => {
    const saved = createEmitter<Saved>();
    expectTypeOf(saved).toEqualTypeOf<Emitter<Saved>>();
    saved.on((event) => expectTypeOf(event).toEqualTypeOf<Saved>());
    expectTypeOf(saved.on).returns.toEqualTypeOf<() => void>();
    // @ts-expect-error: the payload is missing `at`
    saved.emit({ id: "1" });
    // @ts-expect-error: size is read-only
    saved.size = 0;
  });

  it("BetterJsError is an Error with an optional code", () => {
    const e = new BetterJsError("timed out", { code: "E_TIMEOUT", cause: 1 });
    expectTypeOf(e).toMatchTypeOf<Error>();
    expectTypeOf(e.code).toEqualTypeOf<string | undefined>();
    // @ts-expect-error: code is a string
    void new BetterJsError("x", { code: 1 });
  });
});

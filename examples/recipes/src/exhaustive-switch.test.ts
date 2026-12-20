import { describe, expect, it } from "vitest";
import { assertNever } from "@betterjs-dev/utils";
import { area, type Shape } from "./exhaustive-switch.js";

describe("area", () => {
  it("handles every shape", () => {
    expect(area({ kind: "square", side: 3 })).toBe(9);
    expect(area({ kind: "rect", width: 2, height: 5 })).toBe(10);
    expect(area({ kind: "circle", radius: 1 })).toBeCloseTo(Math.PI);
  });

  it("throws on a value the types ruled out (bad data at runtime)", () => {
    expect(() => area({ kind: "hexagon" } as unknown as Shape)).toThrow(/hexagon/);
  });

  it("a missing case is a compile error", () => {
    // This function forgets "circle": the @ts-expect-error below is what
    // `pnpm typecheck` checks. If the switch were complete, it would fail.
    function forgetful(shape: Shape): number {
      switch (shape.kind) {
        case "square":
          return shape.side ** 2;
        case "rect":
          return shape.width * shape.height;
        default:
          // @ts-expect-error: Argument of type '{ kind: "circle" … }' is not assignable to 'never'
          return assertNever(shape);
      }
    }
    expect(forgetful({ kind: "square", side: 2 })).toBe(4);
  });
});

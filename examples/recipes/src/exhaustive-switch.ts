/**
 * Make a switch fail to compile when a case is missing
 *
 * Add a new kind to a union and every `switch` over it should have to handle
 * it. Ending the switch with `assertNever` makes that a compile error: if a
 * kind is left unhandled, `shape` is no longer `never` in the default branch
 * and the call doesn't type-check. At runtime it throws, which catches bad
 * data that slipped past the types (a newer API, a hand-edited file).
 */
import { assertNever } from "@betterjs-dev/utils";

export type Shape =
  | { kind: "square"; side: number }
  | { kind: "rect"; width: number; height: number }
  | { kind: "circle"; radius: number };

export function area(shape: Shape): number {
  switch (shape.kind) {
    case "square":
      return shape.side ** 2;
    case "rect":
      return shape.width * shape.height;
    case "circle":
      return Math.PI * shape.radius ** 2;
    default:
      // `shape` is `never` here; the cast only reads its kind for the message.
      return assertNever(shape, `unknown shape: ${(shape as { kind: string }).kind}`);
  }
}

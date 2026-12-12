/**
 * Throws unless `condition` is truthy, narrowing it for the rest of the scope.
 *
 * @example
 * invariant(user, "user is required");
 * user.name; // user is no longer nullable here
 */
export function invariant(condition: unknown, message = "Invariant violated"): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * Marks an unreachable branch in an exhaustive switch.
 *
 * @example
 * switch (shape.kind) {
 *   case "circle": return area(shape);
 *   case "square": return side(shape);
 *   default: return assertNever(shape);
 * }
 */
export function assertNever(value: never, message = "Unexpected value"): never {
  throw new Error(`${message}: ${String(value)}`);
}

import type { DeepPartial } from "@betterjs-dev/types";

/**
 * Reads a nested value by path, returning `undefined` when any step is
 * missing.
 *
 * @example
 * getIn({ a: { b: [1, 2] } }, ["a", "b", 1]); // 2
 */
export function getIn<T = unknown>(value: unknown, path: readonly PropertyKey[]): T | undefined {
  let current: unknown = value;
  for (const key of path) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current as T | undefined;
}

/**
 * Returns a copy of `value` with `replacement` at `path`, sharing every
 * untouched branch.
 *
 * Objects and arrays along the path are copied; missing steps become plain
 * objects.
 *
 * @example
 * setIn(state, ["user", "name"], "Ada");
 */
export function setIn<T>(value: T, path: readonly PropertyKey[], replacement: unknown): T {
  if (path.length === 0) return replacement as T;
  const [head, ...rest] = path;
  const child = (value as Record<PropertyKey, unknown> | undefined)?.[head!];
  const next = setIn(child, rest, replacement);
  if (Array.isArray(value)) {
    const copy = value.slice();
    copy[head as number] = next;
    return copy as unknown as T;
  }
  const copy: Record<PropertyKey, unknown> = { ...(value as Record<PropertyKey, unknown>) };
  copy[head!] = next;
  return copy as T;
}

/**
 * Applies `updater` to the value at `path`, returning a copy of `value`.
 *
 * @example
 * updateIn(cart, ["items", 0, "qty"], (qty) => (qty as number) + 1);
 */
export function updateIn<T>(
  value: T,
  path: readonly PropertyKey[],
  updater: (current: unknown) => unknown,
): T {
  if (path.length === 0) return updater(value) as T;
  const [head, ...rest] = path;
  const child = (value as Record<PropertyKey, unknown> | undefined)?.[head!];
  return setIn(value, [head!], updateIn(child, rest, updater));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !(value instanceof RegExp)
  );
}

/**
 * Deep-merges `patch` into `base`, returning a new value.
 *
 * Plain objects merge recursively; arrays and other values are replaced.
 * `undefined` patch values are ignored.
 *
 * @example
 * mergeDeep({ a: { x: 1, y: 2 } }, { a: { y: 3 } }); // { a: { x: 1, y: 3 } }
 */
export function mergeDeep<T extends Record<string, unknown>>(base: T, patch: DeepPartial<T>): T {
  const out: Record<string, unknown> = { ...base };
  for (const [key, patchValue] of Object.entries(patch as Record<string, unknown>)) {
    if (patchValue === undefined) continue;
    const baseValue = out[key];
    out[key] =
      isPlainObject(baseValue) && isPlainObject(patchValue)
        ? mergeDeep(baseValue, patchValue)
        : patchValue;
  }
  return out as T;
}

/**
 * Recursively freezes `value` and everything inside it, then returns it.
 *
 * Note: freezing mutates the object's frozen state (not its values); use it on
 * values you own.
 */
export function freezeDeep<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const key of Reflect.ownKeys(value)) {
      freezeDeep((value as Record<PropertyKey, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

/**
 * A copy of `value` with only `keys`.
 *
 * @example
 * pick({ a: 1, b: 2, c: 3 }, ["a", "c"]); // { a: 1, c: 3 }
 */
export function pick<T extends object, K extends keyof T>(
  value: T,
  keys: readonly K[],
): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const key of keys) {
    if (Object.hasOwn(value, key)) out[key] = value[key];
  }
  return out;
}

/**
 * A copy of `value` without `keys`.
 *
 * @example
 * omit({ a: 1, b: 2, c: 3 }, ["b"]); // { a: 1, c: 3 }
 */
export function omit<T extends object, K extends keyof T>(
  value: T,
  keys: readonly K[],
): Omit<T, K> {
  const drop = new Set<PropertyKey>(keys);
  const out: Record<PropertyKey, unknown> = {};
  for (const key of Reflect.ownKeys(value)) {
    if (!drop.has(key)) out[key] = (value as Record<PropertyKey, unknown>)[key];
  }
  return out as Omit<T, K>;
}

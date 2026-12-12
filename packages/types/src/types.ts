/**
 * A nominal type: `Brand<string, "UserId">` is a string that only code holding
 * a `UserId` can pass.
 *
 * @example
 * type UserId = Brand<string, "UserId">;
 * const id = "abc" as UserId;
 */
export type Brand<T, B extends string> = T & { readonly __brand: B };

/**
 * Removes the brand from a branded type.
 *
 * @example
 * type Raw = Unbrand<Brand<string, "UserId">>; // string
 */
export type Unbrand<T> = T extends Brand<infer U, string> ? U : T;

/**
 * Flattens an intersection so editors show one object instead of `A & B & C`.
 *
 * @example
 * type Flat = Prettify<{ a: 1 } & { b: 2 }>; // { a: 1; b: 2 }
 */
export type Prettify<T> = { [K in keyof T]: T[K] } & {};

/**
 * Makes every property, nested ones included, readonly.
 */
export type DeepReadonly<T> = T extends (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
      : T;

/**
 * Makes every property, nested ones included, optional.
 */
export type DeepPartial<T> = T extends (infer U)[]
  ? DeepPartial<U>[]
  : T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? { [K in keyof T]?: DeepPartial<T[K]> }
      : T;

/**
 * Any value that survives `JSON.parse` / `JSON.stringify`.
 */
export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;

/**
 * A JSON object.
 */
export type JsonObject = { [key: string]: JsonValue };

/**
 * A JSON array.
 */
export type JsonArray = JsonValue[];

/**
 * An array with at least one item.
 *
 * @example
 * const xs: NonEmptyArray<number> = [1];
 * const bad: NonEmptyArray<number> = []; // type error
 */
export type NonEmptyArray<T> = [T, ...T[]];

/**
 * A string-keyed record.
 */
export type Dictionary<T> = Record<string, T>;

/**
 * `T` or a missing value.
 */
export type Maybe<T> = T | null | undefined;

/**
 * JavaScript's primitive values.
 */
export type Primitive = string | number | boolean | bigint | symbol | null | undefined;

/**
 * Keeps editor autocompletion for known strings while accepting any string.
 *
 * @example
 * type Color = LooseAutocomplete<"red" | "green">;
 * const a: Color = "red";   // suggested
 * const b: Color = "blue";  // still allowed
 */
export type LooseAutocomplete<T extends string> = T | (string & {});

/**
 * Requires at least one of `Keys` to be present.
 *
 * @example
 * type Opts = RequireAtLeastOne<{ a?: number; b?: number }>; // needs a or b
 */
export type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Omit<T, Keys> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>>;
  }[Keys];

/**
 * Requires exactly one of `Keys` to be present.
 *
 * @example
 * type Auth = RequireExactlyOne<{ password?: string; token?: string }>;
 */
export type RequireExactlyOne<T, Keys extends keyof T = keyof T> = Omit<T, Keys> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & { [Other in Exclude<Keys, K>]?: never };
  }[Keys];

/**
 * Allows exactly one of two types, not both.
 *
 * @example
 * type Shape = XOR<{ circle: number }, { square: number }>;
 */
export type XOR<T, U> = T | U extends object
  ? | (T & { [K in Exclude<keyof U, keyof T>]?: never })
    | (U & { [K in Exclude<keyof T, keyof U>]?: never })
  : T | U;

/**
 * Turns a union into an intersection.
 *
 * @example
 * type Both = UnionToIntersection<{ a: 1 } | { b: 2 }>; // { a: 1 } & { b: 2 }
 */
export type UnionToIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (
  arg: infer I,
) => void
  ? I
  : never;

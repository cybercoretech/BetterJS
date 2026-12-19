import { err, ok, type Result } from "@betterjs-dev/result";
import type { StandardSchemaV1 } from "./standard-schema.js";

/**
 * One reason a value failed validation.
 */
export interface ValidationIssue {
  /** Where in the value it failed: keys and array indexes from the root. */
  readonly path: readonly (string | number)[];
  /** Human-readable reason. */
  readonly message: string;
}

/**
 * Thrown by {@link Validator.parse} when a value is invalid.
 */
export class ValidationError extends Error {
  /** Every issue found, not only the first. */
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(
      issues.length === 1
        ? `validation failed at ${formatPath(issues[0]!.path)}: ${issues[0]!.message}`
        : `validation failed: ${issues.map((issue) => `${formatPath(issue.path)}: ${issue.message}`).join("; ")}`,
    );
    this.name = "ValidationError";
    this.issues = issues;
  }
}

declare const validatorType: unique symbol;

/**
 * A runtime validator for `T`.
 *
 * `parse` throws a {@link ValidationError} on invalid input; `safeParse`
 * returns a `Result` instead. Every method returns a new validator.
 *
 * Every validator is also a Standard Schema v1 (`~standard`), so it works in
 * tools that accept one, such as tRPC, Hono or TanStack Form.
 */
export interface Validator<T> extends StandardSchemaV1<unknown, T> {
  /** Phantom marker carrying `T` for inference; never set at runtime. */
  readonly [validatorType]?: T;

  /**
   * Validates `value` and returns it typed as `T`.
   *
   * @throws {ValidationError} when the value is invalid.
   */
  parse(value: unknown): T;

  /**
   * Validates `value`, returning `ok(T)` or `err(ValidationError)`.
   */
  safeParse(value: unknown): Result<T, ValidationError>;

  /** Accepts `undefined` as well. */
  optional(): Validator<T | undefined>;

  /** Accepts `null` as well. */
  nullable(): Validator<T | null>;

  /** Adds a predicate check with an optional message. */
  refine(check: (value: T) => boolean, message?: string): Validator<T>;

  /** Maps a valid value into a new type. */
  transform<U>(fn: (value: T) => U): Validator<U>;
}

/**
 * The type a validator accepts: `Infer<typeof schema>`.
 */
export type Infer<V> = V extends Validator<infer T> ? T : never;

const FAILED = Symbol("failed");

/** The `vendor` this library reports in Standard Schema results. */
const VENDOR = "betterjs";

type Check<T> = (
  value: unknown,
  path: readonly (string | number)[],
  issues: ValidationIssue[],
) => T | typeof FAILED;

function formatPath(path: readonly (string | number)[]): string {
  if (path.length === 0) return "(root)";
  let out = "";
  for (const segment of path) {
    if (typeof segment === "number") {
      out += `[${segment}]`;
    } else {
      out += out === "" ? segment : `.${segment}`;
    }
  }
  return out;
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function describe(value: unknown): string {
  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean") {
    return JSON.stringify(value) ?? type;
  }
  return typeName(value);
}

function create<T>(check: Check<T>): Validator<T> {
  const run = (value: unknown): Result<T, ValidationIssue[]> => {
    const issues: ValidationIssue[] = [];
    const out = check(value, [], issues);
    return out === FAILED ? err(issues) : ok(out);
  };

  return {
    "~standard": {
      version: 1,
      vendor: VENDOR,
      validate(value) {
        const result = run(value);
        return result.ok ? { value: result.value } : { issues: result.error };
      },
    },

    parse(value) {
      const result = run(value);
      if (result.ok) return result.value;
      throw new ValidationError(result.error);
    },

    safeParse(value) {
      const result = run(value);
      return result.ok ? ok(result.value) : err(new ValidationError(result.error));
    },

    optional() {
      return create<T | undefined>((value, path, issues) =>
        value === undefined ? undefined : check(value, path, issues),
      );
    },

    nullable() {
      return create<T | null>((value, path, issues) =>
        value === null ? null : check(value, path, issues),
      );
    },

    refine(fn, message = "failed refinement") {
      return create<T>((value, path, issues) => {
        const out = check(value, path, issues);
        if (out === FAILED) return FAILED;
        if (!fn(out)) {
          issues.push({ path, message });
          return FAILED;
        }
        return out;
      });
    },

    transform<U>(fn: (value: T) => U): Validator<U> {
      return create<U>((value, path, issues) => {
        const out = check(value, path, issues);
        return out === FAILED ? FAILED : fn(out);
      });
    },
  };
}

/**
 * Validates strings.
 *
 * @example
 * string().parse("hi"); // "hi"
 * string().parse(1); // throws ValidationError
 */
export function string(): Validator<string> {
  return create<string>((value, path, issues) => {
    if (typeof value === "string") return value;
    issues.push({ path, message: `expected string, got ${typeName(value)}` });
    return FAILED;
  });
}

/**
 * Validates finite numbers.
 */
export function number(): Validator<number> {
  return create<number>((value, path, issues) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    issues.push({ path, message: `expected number, got ${describe(value)}` });
    return FAILED;
  });
}

/**
 * Validates booleans.
 */
export function boolean(): Validator<boolean> {
  return create<boolean>((value, path, issues) => {
    if (typeof value === "boolean") return value;
    issues.push({ path, message: `expected boolean, got ${typeName(value)}` });
    return FAILED;
  });
}

/**
 * Validates one exact literal value.
 *
 * @example
 * literal("admin").parse("admin"); // "admin"
 */
export function literal<const T extends string | number | boolean>(expected: T): Validator<T> {
  return create<T>((value, path, issues) => {
    if (value === expected) return expected;
    issues.push({
      path,
      message: `expected ${JSON.stringify(expected)}, got ${describe(value)}`,
    });
    return FAILED;
  });
}

/**
 * Accepts anything, typed `unknown`. Useful as an escape hatch.
 */
export function unknown(): Validator<unknown> {
  return create<unknown>((value) => value);
}

/**
 * Validates an array where every item matches `item`.
 *
 * @example
 * array(number()).parse([1, 2]); // [1, 2]
 */
export function array<T>(item: Validator<T>): Validator<T[]> {
  return create<T[]>((value, path, issues) => {
    if (!Array.isArray(value)) {
      issues.push({ path, message: `expected array, got ${typeName(value)}` });
      return FAILED;
    }
    let failed = false;
    const out: T[] = [];
    for (let index = 0; index < value.length; index++) {
      const result = item.safeParse(value[index]);
      if (result.ok) {
        out.push(result.value);
      } else {
        failed = true;
        for (const issue of result.error.issues) {
          issues.push({ ...issue, path: [index, ...issue.path] });
        }
      }
    }
    return failed ? FAILED : out;
  });
}

type Shape = Record<string, Validator<unknown>>;

type ObjectOutput<S extends Shape> = {
  [K in keyof S as undefined extends Infer<S[K]> ? never : K]: Infer<S[K]>;
} & {
  [K in keyof S as undefined extends Infer<S[K]> ? K : never]?: Exclude<Infer<S[K]>, undefined>;
};

/**
 * Validates an object against a shape. Extra keys are dropped.
 *
 * Keys whose validator is `optional()` become optional properties.
 *
 * @example
 * const user = object({ name: string(), age: number().optional() });
 * user.parse({ name: "Ada" }); // { name: "Ada" }
 */
export function object<S extends Shape>(shape: S): Validator<ObjectOutput<S>> {
  return create<ObjectOutput<S>>((value, path, issues) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      issues.push({ path, message: `expected object, got ${typeName(value)}` });
      return FAILED;
    }
    let failed = false;
    const out: Record<string, unknown> = {};
    for (const [key, validator] of Object.entries(shape)) {
      const result = validator.safeParse((value as Record<string, unknown>)[key]);
      if (result.ok) {
        out[key] = result.value;
      } else {
        failed = true;
        for (const issue of result.error.issues) {
          issues.push({ ...issue, path: [key, ...issue.path] });
        }
      }
    }
    return failed ? FAILED : (out as ObjectOutput<S>);
  });
}

/**
 * Validates a value against the first matching option.
 *
 * @example
 * union([string(), number()]).parse("a"); // "a"
 */
export function union<const V extends readonly [Validator<unknown>, ...Validator<unknown>[]]>(
  options: V,
): Validator<Infer<V[number]>> {
  return create<Infer<V[number]>>((value, path, issues) => {
    const reasons: string[] = [];
    for (const option of options) {
      const result = option.safeParse(value);
      if (result.ok) return result.value as Infer<V[number]>;
      reasons.push(...result.error.issues.map((issue) => issue.message));
    }
    issues.push({ path, message: `no union variant matched (${reasons.join("; ")})` });
    return FAILED;
  });
}

/**
 * A validator built from any Standard Schema, such as a zod, valibot or
 * arktype schema. Methods are async because a Standard Schema may validate
 * asynchronously.
 */
export interface StandardValidator<T> {
  /**
   * Resolves with the validated value.
   *
   * @throws {ValidationError} (as a rejection) when the value is invalid.
   */
  parse(value: unknown): Promise<T>;

  /** Resolves with `ok(T)` or `err(ValidationError)`. */
  safeParse(value: unknown): Promise<Result<T, ValidationError>>;
}

function toKey(segment: PropertyKey | StandardSchemaV1.PathSegment): string | number {
  const key = typeof segment === "object" ? segment.key : segment;
  return typeof key === "number" ? key : String(key);
}

/**
 * Wraps a Standard Schema from any library so it returns a `Result` with a
 * {@link ValidationError}, like the validators in this package.
 *
 * @example
 * import { z } from "zod";
 * const user = fromStandard(z.object({ name: z.string() }));
 * const result = await user.safeParse(input); // Result<{ name: string }, ValidationError>
 */
export function fromStandard<S extends StandardSchemaV1>(
  schema: S,
): StandardValidator<StandardSchemaV1.InferOutput<S>> {
  type T = StandardSchemaV1.InferOutput<S>;
  const safeParse = async (value: unknown): Promise<Result<T, ValidationError>> => {
    const result = await schema["~standard"].validate(value);
    if (!result.issues) return ok(result.value as T);
    return err(
      new ValidationError(
        result.issues.map((issue) => ({
          message: issue.message,
          path: (issue.path ?? []).map(toKey),
        })),
      ),
    );
  };
  return {
    safeParse,
    async parse(value) {
      const result = await safeParse(value);
      if (result.ok) return result.value;
      throw result.error;
    },
  };
}

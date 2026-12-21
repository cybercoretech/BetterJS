/**
 * A successful outcome holding a value.
 */
export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}

/**
 * A failed outcome holding an error.
 */
export interface Err<E> {
  readonly ok: false;
  readonly error: E;
}

/**
 * Either an {@link Ok} or an {@link Err}.
 *
 * `E` defaults to `Error`, which fits the common case of catching thrown
 * exceptions. Use a narrower error type when the failure modes are known.
 *
 * @example
 * function parse(json: string): Result<unknown, SyntaxError> {
 *   try {
 *     return ok(JSON.parse(json));
 *   } catch (e) {
 *     return err(e as SyntaxError);
 *   }
 * }
 */
export type Result<T, E = Error> = Ok<T> | Err<E>;

/**
 * Builds a successful {@link Result}.
 *
 * @example
 * ok(42); // { ok: true, value: 42 }
 */
export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

/**
 * Builds a failed {@link Result}. A string or number error keeps its literal
 * type (`err("not-found")` is `Err<"not-found">`), so a union of error codes
 * can be checked.
 *
 * @example
 * err(new Error("nope")); // { ok: false, error: Error("nope") }
 * err("not-found"); // Err<"not-found">
 */
// `{} | null | undefined` accepts every value, `unknown` included. Because
// it names primitives (null, undefined), TypeScript keeps literal types for E
// instead of widening them.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export function err<E extends {} | null | undefined>(error: E): Err<E> {
  return { ok: false, error };
}

/**
 * Narrows a {@link Result} to its success case.
 */
export function isOk<T, E>(result: Result<T, E>): result is Ok<T> {
  return result.ok;
}

/**
 * Narrows a {@link Result} to its failure case.
 */
export function isErr<T, E>(result: Result<T, E>): result is Err<E> {
  return !result.ok;
}

/**
 * Transforms the value of a success, leaving a failure untouched.
 *
 * @example
 * map(ok(2), (n) => n * 10); // ok(20)
 * map(err("bad"), (n) => n * 10); // err("bad")
 */
export function map<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

/**
 * Transforms the error of a failure, leaving a success untouched.
 *
 * @example
 * mapErr(err("bad"), (e) => e.length); // err(3)
 * mapErr(ok(1), (e) => e.length); // ok(1)
 */
export function mapErr<T, E, F>(result: Result<T, E>, fn: (error: E) => F): Result<T, F> {
  return result.ok ? result : err(fn(result.error));
}

/**
 * Chains a function that itself returns a {@link Result}.
 *
 * The failure case short-circuits: `fn` is only called on success.
 *
 * @example
 * andThen(ok(2), (n) => n > 0 ? ok(1 / n) : err("divide by zero"));
 */
export function andThen<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, E>,
): Result<U, E> {
  return result.ok ? fn(result.value) : result;
}

/**
 * Returns the success value, or a fallback on failure.
 *
 * @example
 * unwrapOr(ok(1), 0); // 1
 * unwrapOr(err("x"), 0); // 0
 */
export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

/**
 * Returns the success value, or throws the error on failure.
 *
 * Prefer this only at boundaries where failure is genuinely exceptional.
 */
export function unwrap<T, E>(result: Result<T, E>): T {
  if (result.ok) return result.value;
  throw result.error;
}

/**
 * Returns the success value, or throws an {@link Error} with `message` on
 * failure.
 */
export function expect<T, E>(result: Result<T, E>, message: string): T {
  if (result.ok) return result.value;
  throw new Error(`${message}: ${String(result.error)}`);
}

/**
 * Folds both cases of a {@link Result} into one value.
 *
 * @example
 * match(ok(1), { ok: (v) => `got ${v}`, err: (e) => `failed: ${e}` }); // "got 1"
 */
export function match<T, E, U>(
  result: Result<T, E>,
  cases: { ok: (value: T) => U; err: (error: E) => U },
): U {
  return result.ok ? cases.ok(result.value) : cases.err(result.error);
}

/**
 * Runs `fn` and captures a thrown exception as a failure.
 *
 * The error is typed `unknown` because JavaScript can throw anything; narrow it
 * with {@link mapErr} if the failure modes are known.
 *
 * @example
 * tryCatch(() => JSON.parse("{"));
 */
export function tryCatch<T>(fn: () => T): Result<T, unknown> {
  try {
    return ok(fn());
  } catch (error) {
    return err(error);
  }
}

/**
 * Awaits a promise and captures rejection as a failure.
 *
 * @example
 * await fromPromise(fetch("https://example.com"));
 */
export async function fromPromise<T>(promise: Promise<T>): Promise<Result<T, unknown>> {
  try {
    return ok(await promise);
  } catch (error) {
    return err(error);
  }
}

/**
 * Combines many results into one result of an array.
 *
 * Returns the first failure, in order, if any result failed.
 *
 * @example
 * all([ok(1), ok(2)]); // ok([1, 2])
 * all([ok(1), err("x")]); // err("x")
 */
export function all<T, E>(results: readonly Result<T, E>[]): Result<T[], E> {
  const values: T[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    values.push(result.value);
  }
  return ok(values);
}

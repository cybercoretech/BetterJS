/**
 * Builds a successful {@link Result}.
 *
 * @example
 * ok(42); // { ok: true, value: 42 }
 */
export function ok(value) {
    return { ok: true, value };
}
/**
 * Builds a failed {@link Result}.
 *
 * @example
 * err(new Error("nope")); // { ok: false, error: Error("nope") }
 */
export function err(error) {
    return { ok: false, error };
}
/**
 * Narrows a {@link Result} to its success case.
 */
export function isOk(result) {
    return result.ok;
}
/**
 * Narrows a {@link Result} to its failure case.
 */
export function isErr(result) {
    return !result.ok;
}
/**
 * Transforms the value of a success, leaving a failure untouched.
 *
 * @example
 * map(ok(2), (n) => n * 10); // ok(20)
 * map(err("bad"), (n) => n * 10); // err("bad")
 */
export function map(result, fn) {
    return result.ok ? ok(fn(result.value)) : result;
}
/**
 * Transforms the error of a failure, leaving a success untouched.
 *
 * @example
 * mapErr(err("bad"), (e) => e.length); // err(3)
 * mapErr(ok(1), (e) => e.length); // ok(1)
 */
export function mapErr(result, fn) {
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
export function andThen(result, fn) {
    return result.ok ? fn(result.value) : result;
}
/**
 * Returns the success value, or a fallback on failure.
 *
 * @example
 * unwrapOr(ok(1), 0); // 1
 * unwrapOr(err("x"), 0); // 0
 */
export function unwrapOr(result, fallback) {
    return result.ok ? result.value : fallback;
}
/**
 * Returns the success value, or throws the error on failure.
 *
 * Prefer this only at boundaries where failure is genuinely exceptional.
 */
export function unwrap(result) {
    if (result.ok)
        return result.value;
    throw result.error;
}
/**
 * Returns the success value, or throws an {@link Error} with `message` on
 * failure.
 */
export function expect(result, message) {
    if (result.ok)
        return result.value;
    throw new Error(`${message}: ${String(result.error)}`);
}
/**
 * Folds both cases of a {@link Result} into one value.
 *
 * @example
 * match(ok(1), { ok: (v) => `got ${v}`, err: (e) => `failed: ${e}` }); // "got 1"
 */
export function match(result, cases) {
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
export function tryCatch(fn) {
    try {
        return ok(fn());
    }
    catch (error) {
        return err(error);
    }
}
/**
 * Awaits a promise and captures rejection as a failure.
 *
 * @example
 * await fromPromise(fetch("https://example.com"));
 */
export async function fromPromise(promise) {
    try {
        return ok(await promise);
    }
    catch (error) {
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
export function all(results) {
    const values = [];
    for (const result of results) {
        if (!result.ok)
            return result;
        values.push(result.value);
    }
    return ok(values);
}

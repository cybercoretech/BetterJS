import { err, ok, type Result } from "@betterjs-dev/result";
import { isRetryable, type HttpError } from "./errors.js";
import type { StandardSchemaV1 } from "./standard-schema.js";

/** How to read the response body. */
export type BodyType = "json" | "text" | "bytes" | "none";

/** The data a request gives: the schema's output, or what `as` reads. */
export type DataOf<S, A> = S extends StandardSchemaV1
  ? StandardSchemaV1.InferOutput<S>
  : A extends "text"
    ? string
    : A extends "bytes"
      ? Uint8Array
      : A extends "none"
        ? undefined
        : unknown;

/** A fetch function: the global one, or your own for tests and proxies. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Retry settings. Waits grow by `backoff`, with random jitter of up to 50%. */
export interface RetryOptions {
  /**
   * Total attempts, including the first. Defaults to 2 for GET, HEAD, OPTIONS,
   * PUT and DELETE, and 1 for other methods (so a POST is never repeated
   * unless you ask).
   */
  attempts?: number;
  /** Wait before the first retry, in milliseconds. Defaults to `200`. */
  delay?: number;
  /** Multiplier for each later wait. Defaults to `2`. */
  backoff?: number;
  /**
   * Longest single wait, in milliseconds. Defaults to `5000`. A `Retry-After`
   * longer than this ends the retries instead of waiting.
   */
  maxDelay?: number;
  /** Which errors to retry. Defaults to {@link isRetryable}. */
  retryOn?: (error: HttpError, attempt: number) => boolean;
}

/** Options shared by requests and clients. */
export interface CommonOptions {
  /** Extra headers. */
  headers?: ConstructorParameters<typeof Headers>[0];
  /**
   * Milliseconds for each attempt, covering the answer and reading the body.
   * The request is aborted when it runs out. `false` turns it off. Defaults to
   * `10000`.
   */
  timeout?: number | false;
  /** Retry settings, or `false` for one attempt only. */
  retry?: RetryOptions | false;
  /** Largest body to read, in bytes. Defaults to 10 MB. */
  maxBytes?: number;
  /** The fetch to use. Defaults to the global `fetch`. */
  fetch?: Fetch;
  /** Other fetch options (credentials, cache, redirect, mode…), passed through. */
  init?: Omit<RequestInit, "method" | "headers" | "body" | "signal">;
}

/** Options for {@link request}. */
export type RequestOptions<
  S extends StandardSchemaV1 | undefined = undefined,
  A extends BodyType = "json",
> = CommonOptions & {
  /** The HTTP method. Defaults to `"GET"`. */
  method?: string;
  /** Query parameters to add; `undefined` values are skipped. */
  query?: Record<string, string | number | boolean | undefined>;
  /** A schema for the body: any Standard Schema (BetterJS, zod, valibot…). */
  schema?: S;
  /** How to read the body. Defaults to `"json"`; an empty body gives `undefined`. */
  as?: A;
  /** Cancels the request, including any wait between attempts. */
  signal?: AbortSignal;
  /** With a client's `baseUrl`: allow a URL on another origin. Defaults to `false`. */
  allowOtherOrigin?: boolean;
} & (
    | {
        /** A value to send as JSON; sets `content-type: application/json`. */
        json?: undefined;
        /** A body to send as it is (FormData, Blob, string…). */
        body?: NonNullable<RequestInit["body"]>;
      }
    | { json: unknown; body?: undefined }
  );

/** A successful answer. */
export interface HttpResponse<T> {
  /** The body, read as asked and checked by the schema. */
  readonly data: T;
  readonly status: number;
  readonly headers: Headers;
  /** The final URL, after any redirects. */
  readonly url: string;
  /** How many attempts it took. */
  readonly attempts: number;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS", "PUT", "DELETE"]);
const ERROR_BODY_BYTES = 2048;
const TIMEOUT = Symbol("timeout");

type Outcome<T> = Result<HttpResponse<T>, HttpError>;
// An error before `attempts` is known.
type Failure = HttpError extends infer E
  ? E extends HttpError
    ? Omit<E, "attempts">
    : never
  : never;

/** Rejects with the signal's reason when it aborts; otherwise follows `promise`. */
function untilAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    promise.catch(() => {});
    return Promise.reject(signal.reason);
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}

/**
 * Reads at most `limit` bytes. With `truncate`, stops there and returns what
 * it has; otherwise returns `undefined` when the body is bigger.
 */
async function readBody(
  response: Response,
  limit: number,
  signal: AbortSignal,
  truncate = false,
): Promise<Uint8Array | undefined> {
  const length = Number(response.headers.get("content-length") ?? Number.NaN);
  if (!truncate && length > limit) {
    response.body?.cancel().catch(() => {});
    return undefined;
  }
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await untilAbort(reader.read(), signal);
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
      if (total > limit) {
        reader.cancel().catch(() => {});
        if (!truncate) return undefined;
        break;
      }
    }
  } catch (error) {
    reader.cancel().catch(() => {});
    throw error;
  }
  const bytes = new Uint8Array(Math.min(total, limit));
  let offset = 0;
  for (const chunk of chunks) {
    const part = chunk.subarray(0, bytes.length - offset);
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

/** Milliseconds a `Retry-After` header asks for, or `undefined`. */
function retryAfter(error: HttpError): number | undefined {
  if (error.kind !== "status" || (error.status !== 429 && error.status !== 503)) return undefined;
  const value = error.headers.get("retry-after")?.trim();
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

/** Resolves after `ms`, or rejects with the reason when `signal` aborts. */
function wait(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** The URL, method and fetch options for every attempt, or why there are none. */
interface Plan {
  url: string;
  method: string;
  init: RequestInit;
}

function plan(
  input: string | URL,
  options: RequestOptions<StandardSchemaV1 | undefined, BodyType>,
  baseUrl: URL | undefined,
): Result<Plan, string> {
  const method = (options.method ?? "GET").toUpperCase();
  const { timeout, maxBytes, retry } = options;
  if (timeout !== undefined && timeout !== false && !(timeout >= 0 && Number.isFinite(timeout))) {
    return err(`timeout must be a finite number >= 0 or false, got ${timeout}`);
  }
  if (maxBytes !== undefined && !(maxBytes >= 0)) {
    return err(`maxBytes must be >= 0, got ${maxBytes}`);
  }
  if (retry && retry.attempts !== undefined) {
    if (!Number.isInteger(retry.attempts) || retry.attempts < 1) {
      return err(`retry.attempts must be an integer >= 1, got ${retry.attempts}`);
    }
  }
  if (options.json !== undefined && options.body !== undefined) {
    return err("json and body can't both be given");
  }

  let url: URL;
  try {
    if (baseUrl) {
      const raw = String(input);
      const absolute = /^[a-z][a-z\d+.-]*:/i.test(raw);
      url = absolute ? new URL(raw) : new URL(raw.replace(/^\/+/, ""), baseUrl);
      if (url.origin !== baseUrl.origin && !options.allowOtherOrigin) {
        return err(`${url.origin} is not the client's origin (${baseUrl.origin})`);
      }
    } else {
      const here = (globalThis as { location?: { href?: string } }).location?.href;
      url = new URL(input, here);
    }
  } catch {
    return err(`can't resolve the URL ${String(input)}`);
  }
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.append(key, String(value));
  }

  const headers = new Headers(options.headers);
  let body = options.body;
  if (options.json !== undefined) {
    try {
      body = JSON.stringify(options.json);
    } catch (error) {
      return err(`json can't be serialized: ${error instanceof Error ? error.message : error}`);
    }
    if (!headers.has("content-type")) headers.set("content-type", "application/json");
  }
  if ((options.as ?? "json") === "json" && !headers.has("accept")) {
    headers.set("accept", "application/json");
  }
  const init: RequestInit = { ...options.init, method, headers };
  if (body !== undefined) init.body = body;
  return ok({ url: url.href, method, init });
}

async function attempt(
  { url, method, init }: Plan,
  options: RequestOptions<StandardSchemaV1 | undefined, BodyType>,
  fetchFn: Fetch,
): Promise<Result<HttpResponse<unknown>, Failure>> {
  const timeout = options.timeout ?? 10_000;
  const limit = options.maxBytes ?? 10 * 1024 * 1024;
  const where = { url, method };
  if (options.signal?.aborted)
    return err({ ...where, kind: "aborted", reason: options.signal.reason });
  const controller = new AbortController();
  const signal = controller.signal;
  const user = options.signal;
  const onUserAbort = () => controller.abort(user?.reason);
  user?.addEventListener("abort", onUserAbort, { once: true });
  const timer =
    timeout === false ? undefined : setTimeout(() => controller.abort(TIMEOUT), timeout);

  const stopped = (cause: unknown): Failure | undefined => {
    if (!signal.aborted) return undefined;
    return signal.reason === TIMEOUT
      ? { ...where, kind: "timeout", ms: timeout as number }
      : { ...where, kind: "aborted", reason: cause === signal.reason ? cause : signal.reason };
  };

  try {
    let response: Response;
    try {
      response = await untilAbort(fetchFn(url, { ...init, signal }), signal);
    } catch (cause) {
      return err(stopped(cause) ?? { ...where, kind: "network", cause });
    }
    const status = response.status;

    let bytes: Uint8Array | undefined;
    try {
      if (!response.ok) {
        bytes = await readBody(response, ERROR_BODY_BYTES, signal, true);
      } else if (options.as === "none") {
        response.body?.cancel().catch(() => {});
        bytes = new Uint8Array(0);
      } else {
        bytes = await readBody(response, limit, signal);
      }
    } catch (cause) {
      return err(stopped(cause) ?? { ...where, kind: "network", cause });
    }

    if (!response.ok) {
      return err({
        ...where,
        kind: "status",
        status,
        statusText: response.statusText,
        headers: response.headers,
        body: new TextDecoder().decode(bytes),
      });
    }
    if (!bytes) return err({ ...where, kind: "too-large", status, limit });

    let data: unknown;
    const as = options.as ?? "json";
    if (as === "bytes") data = bytes;
    else if (as === "text") data = new TextDecoder().decode(bytes);
    else if (as === "json" && bytes.length > 0) {
      try {
        data = JSON.parse(new TextDecoder().decode(bytes));
      } catch (cause) {
        return err({ ...where, kind: "parse", status, cause });
      }
    }

    if (options.schema) {
      let checked: StandardSchemaV1.Result<unknown>;
      try {
        checked = await options.schema["~standard"].validate(data);
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        return err({ ...where, kind: "validation", status, issues: [{ message }] });
      }
      if (checked.issues) {
        return err({ ...where, kind: "validation", status, issues: checked.issues });
      }
      data = checked.value;
    }

    return ok({
      data,
      status,
      headers: response.headers,
      url: response.url || url,
      attempts: 0,
    });
  } finally {
    clearTimeout(timer);
    user?.removeEventListener("abort", onUserAbort);
  }
}

/** @internal Runs a request with an optional client base URL. */
export async function run(
  input: string | URL,
  options: RequestOptions<StandardSchemaV1 | undefined, BodyType> = {},
  baseUrl?: URL,
): Promise<Outcome<unknown>> {
  const method = (options.method ?? "GET").toUpperCase();
  const planned = plan(input, options, baseUrl);
  if (!planned.ok) {
    return err({
      url: String(input),
      method,
      attempts: 0,
      kind: "invalid",
      message: planned.error,
    });
  }
  const fetchFn = options.fetch ?? (globalThis.fetch as Fetch | undefined);
  if (!fetchFn) {
    return err({
      url: planned.value.url,
      method,
      attempts: 0,
      kind: "invalid",
      message: "no fetch is available; pass one as `fetch`",
    });
  }

  const retry = options.retry === false ? undefined : options.retry;
  const attempts =
    options.retry === false ? 1 : (retry?.attempts ?? (SAFE_METHODS.has(method) ? 2 : 1));
  const delay = retry?.delay ?? 200;
  const backoff = retry?.backoff ?? 2;
  const maxDelay = retry?.maxDelay ?? 5000;
  const retryOn = retry?.retryOn ?? isRetryable;

  for (let n = 1; ; n++) {
    const outcome = await attempt(planned.value, options, fetchFn);
    if (outcome.ok) return ok({ ...outcome.value, attempts: n });
    const error = { ...outcome.error, attempts: n } as HttpError;
    if (n >= attempts || !retryOn(error, n)) return err(error);

    const asked = retryAfter(error);
    if (asked !== undefined && asked > maxDelay) return err(error);
    const base = Math.min(delay * backoff ** (n - 1), maxDelay);
    const ms = asked ?? base * (0.5 + Math.random() * 0.5);
    try {
      await wait(ms, options.signal);
    } catch (reason) {
      return err({ url: error.url, method, attempts: n, kind: "aborted", reason });
    }
  }
}

/**
 * Sends one HTTP request and returns a `Result` instead of throwing.
 *
 * Each attempt has its own deadline that aborts the request (`timeout`,
 * 10 s). Requests that are safe to repeat are retried once on network errors,
 * timeouts and temporary statuses; a POST or PATCH is sent once unless you set
 * `retry.attempts`. With a `schema`, the body is checked and typed by it.
 *
 * @example
 * const user = await request("https://example.com/api/users/7", { schema: User });
 * if (user.ok) console.log(user.value.data.name, user.value.status);
 * else console.error(formatError(user.error));
 */
export function request<
  S extends StandardSchemaV1 | undefined = undefined,
  A extends BodyType = "json",
>(url: string | URL, options?: RequestOptions<S, A>): Promise<Outcome<DataOf<S, A>>> {
  return run(url, options as RequestOptions<StandardSchemaV1 | undefined, BodyType>) as Promise<
    Outcome<DataOf<S, A>>
  >;
}

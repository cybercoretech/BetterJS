import type { StandardSchemaV1 } from "./standard-schema.js";

/** Fields every {@link HttpError} has. */
interface Where {
  /** The URL as given, or as resolved when it could be. */
  readonly url: string;
  /** The HTTP method, upper-case. */
  readonly method: string;
  /** How many attempts were made, including the one that failed. */
  readonly attempts: number;
}

/**
 * Why a request failed. A plain object: switch on `kind` and TypeScript
 * checks that every case is handled.
 *
 * - `network`: fetch rejected (DNS, refused or reset connection, CORS).
 * - `timeout`: an attempt took longer than `timeout`; the request was aborted.
 * - `aborted`: your `signal` fired.
 * - `status`: the answer was outside 200–299; `body` holds its first 2 KB.
 * - `too-large`: the body was bigger than `maxBytes`.
 * - `parse`: the body was not valid JSON.
 * - `validation`: the schema rejected the body.
 * - `invalid`: the URL or options were wrong, so nothing was sent.
 */
export type HttpError =
  | (Where & { readonly kind: "network"; readonly cause: unknown })
  | (Where & { readonly kind: "timeout"; readonly ms: number })
  | (Where & { readonly kind: "aborted"; readonly reason: unknown })
  | (Where & {
      readonly kind: "status";
      readonly status: number;
      readonly statusText: string;
      readonly headers: Headers;
      readonly body: string;
    })
  | (Where & { readonly kind: "too-large"; readonly status: number; readonly limit: number })
  | (Where & { readonly kind: "parse"; readonly status: number; readonly cause: unknown })
  | (Where & {
      readonly kind: "validation";
      readonly status: number;
      readonly issues: readonly StandardSchemaV1.Issue[];
    })
  | (Where & { readonly kind: "invalid"; readonly message: string });

const RETRY_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

/**
 * The default retry rule: network errors, timeouts, and the statuses that
 * usually mean "try again" (408, 425, 429, 500, 502, 503, 504). Use it in a
 * `retryOn` of your own to extend the rule rather than rewrite it.
 *
 * @example
 * const retryOn = (error: HttpError) =>
 *   isRetryable(error) || (error.kind === "status" && error.status === 409);
 */
export function isRetryable(error: HttpError): boolean {
  if (error.kind === "network" || error.kind === "timeout") return true;
  return error.kind === "status" && RETRY_STATUSES.has(error.status);
}

const text = (value: unknown): string => (value instanceof Error ? value.message : String(value));

const issuePath = (issue: StandardSchemaV1.Issue): string =>
  issue.path?.length
    ? `${issue.path.map((p) => String(typeof p === "object" ? p.key : p)).join(".")}: `
    : "";

/**
 * One line describing an {@link HttpError}, for logs and messages.
 *
 * @example
 * formatError(error); // "GET https://example.com/users/7 answered 404 Not Found"
 */
export function formatError(error: HttpError): string {
  const head = `${error.method} ${error.url}`;
  let line: string;
  switch (error.kind) {
    case "network":
      line = `${head} failed: ${text(error.cause)}`;
      break;
    case "timeout":
      line = `${head} timed out after ${error.ms} ms`;
      break;
    case "aborted":
      line = `${head} was aborted`;
      break;
    case "status":
      line = `${head} answered ${error.status}${error.statusText ? ` ${error.statusText}` : ""}`;
      break;
    case "too-large":
      line = `${head}: the body is over ${error.limit} bytes`;
      break;
    case "parse":
      line = `${head}: the body is not valid JSON`;
      break;
    case "validation":
      line = `${head}: the body failed validation: ${error.issues
        .map((i) => issuePath(i) + i.message)
        .join("; ")}`;
      break;
    case "invalid":
      line = `${head}: invalid request: ${error.message}`;
      break;
  }
  return error.attempts > 1 ? `${line} (${error.attempts} attempts)` : line;
}

import { err, map, type Result } from "@betterjs-dev/result";
import type { HttpError } from "./errors.js";
import {
  run,
  type BodyType,
  type CommonOptions,
  type DataOf,
  type HttpResponse,
  type RequestOptions,
} from "./request.js";
import type { StandardSchemaV1 } from "./standard-schema.js";

/** Defaults for every request a client sends. */
export interface ClientOptions extends CommonOptions {
  /**
   * Paths are joined onto this, whatever their slashes. A URL on another
   * origin is refused unless the request sets `allowOtherOrigin`, so the
   * client's headers (such as `authorization`) can't leak.
   */
  baseUrl?: string | URL;
}

/** Options for the method shortcuts: everything but `method`. */
export type ShortcutOptions<
  S extends StandardSchemaV1 | undefined = undefined,
  A extends BodyType = "json",
> = RequestOptions<S, A> & { method?: never };

/** A method shortcut: sends one method and returns only the body. */
export type Shortcut = <
  S extends StandardSchemaV1 | undefined = undefined,
  A extends BodyType = "json",
>(
  path: string | URL,
  options?: ShortcutOptions<S, A>,
) => Promise<Result<DataOf<S, A>, HttpError>>;

/** A client made by {@link createClient}. */
export interface Client {
  /** Like `request`, with the client's defaults: returns the full response. */
  request<S extends StandardSchemaV1 | undefined = undefined, A extends BodyType = "json">(
    path: string | URL,
    options?: RequestOptions<S, A>,
  ): Promise<Result<HttpResponse<DataOf<S, A>>, HttpError>>;
  get: Shortcut;
  post: Shortcut;
  put: Shortcut;
  patch: Shortcut;
  delete: Shortcut;
}

type AnyOptions = RequestOptions<StandardSchemaV1 | undefined, BodyType>;

/**
 * Makes a client with a base URL and defaults shared by every request. The
 * method shortcuts return only the body; `request` returns the full response.
 *
 * @example
 * const api = createClient({
 *   baseUrl: "https://example.com/api/",
 *   headers: { authorization: `Bearer ${token}` },
 * });
 * const user = await api.get(`users/${id}`, { schema: User });
 */
export function createClient(defaults: ClientOptions = {}): Client {
  const { baseUrl, ...common } = defaults;
  // An invalid baseUrl surfaces on every request as an `invalid` error.
  let base: URL | undefined;
  let baseError: string | undefined;
  if (baseUrl !== undefined) {
    try {
      base = new URL(String(baseUrl).replace(/\/*$/, "/"));
    } catch {
      baseError = String(baseUrl);
    }
  }

  const send = (path: string | URL, options: AnyOptions = {}) => {
    if (baseError !== undefined) {
      return Promise.resolve(
        err<HttpError>({
          url: String(path),
          method: (options.method ?? "GET").toUpperCase(),
          attempts: 0,
          kind: "invalid",
          message: `can't resolve the client's baseUrl ${baseError}`,
        }),
      );
    }
    const headers = new Headers(common.headers);
    new Headers(options.headers).forEach((value, key) => headers.set(key, value));
    const retry =
      options.retry === false || (options.retry === undefined && common.retry === false)
        ? false
        : { ...(common.retry || {}), ...(options.retry || {}) };
    return run(path, { ...common, ...options, headers, retry } as AnyOptions, base);
  };

  const shortcut =
    (method: string): Shortcut =>
    (path, options) =>
      send(path, { ...(options as AnyOptions), method }).then((result) =>
        map(result, (response) => response.data),
      ) as never;

  return {
    request: (path, options) => send(path, options as AnyOptions) as never,
    get: shortcut("GET"),
    post: shortcut("POST"),
    put: shortcut("PUT"),
    patch: shortcut("PATCH"),
    delete: shortcut("DELETE"),
  };
}

/** Response headers, in any form `new Headers()` takes. */
export type HeadersInit = ConstructorParameters<typeof Headers>[0];

/** A value to send with its own status and headers. Make one with {@link reply}. */
export class Reply<T> {
  /** @internal */
  constructor(
    /** The HTTP status. */
    readonly status: number,
    /** The data, sent as JSON; `undefined` sends no body. */
    readonly data: T,
    /** Extra response headers. */
    readonly headers: HeadersInit | undefined,
  ) {}
}

/**
 * Wraps a value with its own status and headers, for `ok(reply(…))`.
 *
 * @example
 * return ok(reply(201, todo, { location: `/todos/${todo.id}` }));
 */
export function reply<T = undefined>(status: number, data?: T, headers?: HeadersInit): Reply<T> {
  return new Reply(status, data as T, headers);
}

/** Sends `data` as JSON, or no body when it is `undefined`. */
export function send(
  status: number,
  data: unknown,
  headers?: HeadersInit,
  type = "application/json",
): Response {
  const all = new Headers(headers);
  if (data === undefined) return new Response(null, { status, headers: all });
  if (!all.has("content-type")) all.set("content-type", type);
  return new Response(JSON.stringify(data), { status, headers: all });
}

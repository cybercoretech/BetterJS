import type { Result } from "@betterjs-dev/result";
import { Reply, send } from "./reply.js";
import type { StandardSchemaV1 } from "./standard-schema.js";

/** One thing wrong with the request: where it was, the field, and why. */
export interface Issue {
  /** Which part of the request it is in. */
  readonly in: "params" | "query" | "body";
  /** The field, as dotted keys (`items.0.name`); empty for the whole part. */
  readonly path: string;
  /** What is wrong, from the schema. */
  readonly message: string;
}

/** An error response body: RFC 9457 problem details. */
export interface Problem {
  readonly type: "about:blank";
  readonly status: number;
  readonly title: string;
  readonly detail?: string;
  /** Every issue, for a 400 from the schemas. */
  readonly issues?: readonly Issue[];
}

/** How to answer one of your errors. `detail` is optional and shown to the client. */
export interface ErrorInfo {
  readonly status: number;
  readonly title: string;
  readonly detail?: string;
}

type Schema = StandardSchemaV1 | undefined;

/** What {@link handle} checks, how it answers your errors, and its limits. */
export interface HandleSpec {
  /** Schema for the route params the framework passes in. */
  params?: StandardSchemaV1;
  /** Schema for the query string, given as an object of strings (a repeated key gives an array). */
  query?: StandardSchemaV1;
  /** Schema for the JSON body. Without it the body is not read. */
  body?: StandardSchemaV1;
  /**
   * Turns each error your function returns into a status and a message.
   * Type its parameter: TypeScript then checks the function returns no other
   * error. Unmapped errors are a 500.
   */
  errors?: (error: never) => ErrorInfo;
  /**
   * Largest body to read, in bytes. Default 1 MB (1,048,576). `Infinity`
   * turns the limit off. Anything else that is not a number >= 0 (such as
   * NaN) makes every request a 500, reported to `onError`.
   */
  maxBytes?: number;
  /** Called with anything thrown and any error without a mapping, for your logger. */
  onError?: (error: unknown, request: Request) => void;
}

type Out<S, K extends string> = S extends { [_ in K]: infer X }
  ? X extends StandardSchemaV1
    ? StandardSchemaV1.InferOutput<X>
    : undefined
  : undefined;

/** The errors a spec's `errors` mapping accepts: anything when it has none. */
export type ErrorOf<S> = S extends { errors: (error: infer E) => unknown }
  ? [E] extends [never]
    ? unknown
    : E
  : unknown;

/** What your function gets: the checked params, query and body, and the request. */
export interface Input<S> {
  readonly params: Out<S, "params">;
  readonly query: Out<S, "query">;
  readonly body: Out<S, "body">;
  readonly request: Request;
}

const JSON_TYPE = /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i;

function problem(status: number, title: string, extra?: object): Response {
  return send(
    status,
    { type: "about:blank", status, title, ...extra },
    undefined,
    "application/problem+json",
  );
}

async function readJson(request: Request, limit: number): Promise<Response | { value: unknown }> {
  if (!JSON_TYPE.test(request.headers.get("content-type") ?? "")) {
    return problem(415, "The body must be JSON", {
      detail: "Send it with content-type: application/json.",
    });
  }
  const tooLarge = () =>
    problem(413, "The body is too large", { detail: `The limit is ${limit} bytes.` });
  if (Number(request.headers.get("content-length")) > limit) return tooLarge();

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  for (;;) {
    const next = await reader?.read();
    if (!next || next.done) break;
    size += next.value.byteLength;
    if (size > limit) {
      reader?.cancel().catch(() => {});
      return tooLarge();
    }
    chunks.push(next.value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  try {
    return { value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return problem(400, "The body is not valid JSON");
  }
}

/**
 * Makes a web-standard request handler. It checks the params, query and JSON
 * body with your schemas, runs your function with the typed input, and turns
 * the `Result` it returns into a `Response`. Bad input never reaches your
 * function: it gets a 400, 413 or 415. Your errors get the status `errors`
 * gives them. Anything thrown is a 500 that says nothing internal.
 *
 * Route params come from `context.params` (an object or a promise of one),
 * else from `request.params`, which covers Hono, Next.js and Bun.
 *
 * @example
 * export const POST = handle(
 *   {
 *     body: NewTodo,
 *     errors: (error: "list-full") => ({ status: 409, title: "The list is full" }),
 *   },
 *   async ({ body }) => {
 *     if (await isFull()) return err("list-full");
 *     return ok(reply(201, await save(body)));
 *   },
 * );
 */
export function handle<const S extends HandleSpec, T>(
  spec: S & { [K in Exclude<keyof S, keyof HandleSpec>]: never },
  fn: (
    input: Input<NoInfer<S>>,
  ) => Result<T, ErrorOf<NoInfer<S>>> | Promise<Result<T, ErrorOf<NoInfer<S>>>>,
): (request: Request, context?: unknown) => Promise<Response> {
  const { onError, maxBytes = 1024 * 1024 } = spec;
  const errors = spec.errors as ((error: unknown) => ErrorInfo) | undefined;

  return async (request, context) => {
    const report = (error: unknown) => {
      try {
        onError?.(error, request);
      } catch {
        // A failing logger must not change the response.
      }
    };
    const internal = () => problem(500, "Internal server error");

    try {
      // NaN would turn the limit off without a word (Number(process.env.X)
      // when X is unset), so a bad value is a setup error on every request.
      if (!(maxBytes >= 0)) {
        throw new RangeError(
          `maxBytes must be a number >= 0 (Infinity for no limit), got ${maxBytes}`,
        );
      }
      const issues: Issue[] = [];
      const check = async (where: Issue["in"], schema: Schema, value: unknown) => {
        if (!schema) return undefined;
        const checked = await schema["~standard"].validate(value);
        if (!checked.issues) return checked.value;
        for (const issue of checked.issues) {
          const path = (issue.path ?? []).map((part) =>
            String(typeof part === "object" ? part.key : part),
          );
          issues.push({ in: where, path: path.join("."), message: issue.message });
        }
        return undefined;
      };

      const query: Record<string, string | string[]> = Object.create(null);
      for (const [key, value] of new URL(request.url).searchParams) {
        const seen = query[key];
        query[key] = seen === undefined ? value : [...([] as string[]).concat(seen), value];
      }
      let body: unknown;
      if (spec.body) {
        const read = await readJson(request, maxBytes);
        if (read instanceof Response) return read;
        body = read.value;
      }
      const rawParams = await ((context as { params?: unknown } | null | undefined)?.params ??
        (request as { params?: unknown }).params);

      const input = {
        params: await check("params", spec.params, rawParams),
        query: await check("query", spec.query, query),
        body: await check("body", spec.body, body),
        request,
      } as Input<S>;
      if (issues.length) return problem(400, "The request is not valid", { issues });

      const result = await fn(input);
      if (result?.ok === true) {
        const value: unknown = result.value;
        if (value instanceof Response) return value;
        if (value instanceof Reply) return send(value.status, value.data, value.headers);
        return send(value === undefined ? 204 : 200, value);
      }
      if (result?.ok !== false) throw new TypeError("the handler must return a Result (ok or err)");
      if (!errors) {
        report(result.error);
        return internal();
      }
      const { status, title, detail } = errors(result.error);
      if (!(Number.isInteger(status) && status >= 400 && status <= 599)) {
        throw new RangeError(`errors gave status ${status}; it must be 400-599`);
      }
      return problem(status, title, detail === undefined ? undefined : { detail });
    } catch (error) {
      report(error);
      return internal();
    }
  };
}

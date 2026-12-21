import { describe, expectTypeOf, it } from "vitest";
import { err, ok } from "@betterjs-dev/result";
import { boolean, object, string, type Infer } from "@betterjs-dev/validation";
import { handle, reply, type Reply, type StandardSchemaV1 } from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

const Params = object({ list: string() });
const Todo = object({ title: string(), done: boolean().optional() });

// Hand-written copies of each framework's handler slot, so the package needs
// none of them installed.
type NextRoute = (
  request: Request,
  context: { params: Promise<{ list: string }> },
) => Promise<Response> | Response;
type BunRoute = (
  request: Request & { params: { list: string } },
  server: object,
) => Response | Promise<Response>;
type DenoServe = (request: Request, info: { remoteAddr: object }) => Response | Promise<Response>;
type WorkerFetch = (request: Request, env: object, ctx: object) => Response | Promise<Response>;

describe("handler types", () => {
  it("types the input from each schema", () => {
    handle({ params: Params, body: Todo }, (input) => {
      expectTypeOf(input.params).toEqualTypeOf<Infer<typeof Params>>();
      expectTypeOf(input.body).toEqualTypeOf<Infer<typeof Todo>>();
      expectTypeOf(input.query).toEqualTypeOf<undefined>();
      expectTypeOf(input.request).toEqualTypeOf<Request>();
      return ok(undefined);
    });
  });

  it("works with any Standard Schema", () => {
    const Id = {} as StandardSchemaV1<unknown, bigint>;
    handle({ query: Id }, ({ query }) => {
      expectTypeOf(query).toEqualTypeOf<bigint>();
      return ok(undefined);
    });
  });

  it("checks that errors handles every error the function returns", () => {
    const errors = (error: "list-not-found" | "list-full") =>
      error === "list-full" ? { status: 409, title: "Full" } : { status: 404, title: "No list" };

    handle({ errors }, () => (Math.random() > 0.5 ? err("list-full") : ok(1)));
    // @ts-expect-error: "gone" is not an error that `errors` maps
    handle({ errors }, () => err("gone"));
  });

  it("checks errors with a schema written inline in the spec", () => {
    const errors = (error: "list-full") => ({ status: 409, title: error });
    handle({ body: object({ title: string() }), errors }, async ({ body }) => {
      if (body.title === "") return err("list-full");
      return ok(body.title);
    });
    handle(
      { body: object({ title: string() }), errors },
      // @ts-expect-error: "gone" is not an error that `errors` maps
      () => err("gone"),
    );
  });

  it("rejects keys a spec does not have", () => {
    // @ts-expect-error: a typo for `body`
    handle({ bdy: Todo }, () => ok(1));
  });

  it("allows any error without a mapping", () => {
    handle({}, () => err(new Error("x")));
    handle({}, async () => err("x"));
  });

  it("requires the function to return a Result", () => {
    // @ts-expect-error: a plain value is not a Result
    handle({}, () => ({ id: 1 }));
  });

  it("requires a mapping to give a status and a title", () => {
    // @ts-expect-error: title is missing
    handle({ errors: () => ({ status: 400 }) }, () => err("x"));
  });

  it("makes a web-standard handler that fits each framework", () => {
    const h = handle({ params: Params }, () => ok(undefined));
    expectTypeOf(h).toEqualTypeOf<(request: Request, context?: unknown) => Promise<Response>>();
    expectTypeOf(h).toMatchTypeOf<NextRoute>();
    expectTypeOf(h).toMatchTypeOf<BunRoute>();
    expectTypeOf(h).toMatchTypeOf<DenoServe>();
    expectTypeOf(h).toMatchTypeOf<WorkerFetch>();
  });

  it("types a reply by its data", () => {
    expectTypeOf(reply(201, { id: 1 })).toEqualTypeOf<Reply<{ id: number }>>();
    expectTypeOf(reply(204)).toEqualTypeOf<Reply<undefined>>();
  });
});

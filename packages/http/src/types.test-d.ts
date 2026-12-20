import { describe, expectTypeOf, it } from "vitest";
import type { Result } from "@betterjs-dev/result";
import { number, object, string, type Infer } from "@betterjs-dev/validation";
import {
  createClient,
  request,
  type HttpError,
  type HttpResponse,
  type StandardSchemaV1,
} from "./index.js";

// Type-only tests (Vitest's *.test-d.ts convention): they never run, but
// `pnpm typecheck` compiles this file. A wrong assertion fails CI, and so
// does an expected error that no longer happens.

const User = object({ id: number(), name: string() });
type User = Infer<typeof User>;
const api = createClient({ baseUrl: "https://example.com/" });

describe("http types", () => {
  it("infers the data from a schema", () => {
    expectTypeOf(request("https://example.com", { schema: User })).toEqualTypeOf<
      Promise<Result<HttpResponse<User>, HttpError>>
    >();
    expectTypeOf(api.get("u", { schema: User })).toEqualTypeOf<Promise<Result<User, HttpError>>>();
  });

  it("works with any Standard Schema", () => {
    const Id = {} as StandardSchemaV1<unknown, bigint>;
    expectTypeOf(api.get("u", { schema: Id })).toEqualTypeOf<Promise<Result<bigint, HttpError>>>();
  });

  it("gives unknown without a schema, and follows `as`", () => {
    expectTypeOf(api.get("u")).toEqualTypeOf<Promise<Result<unknown, HttpError>>>();
    expectTypeOf(api.get("u", { as: "text" })).toEqualTypeOf<Promise<Result<string, HttpError>>>();
    expectTypeOf(api.get("u", { as: "bytes" })).toEqualTypeOf<
      Promise<Result<Uint8Array, HttpError>>
    >();
    expectTypeOf(api.delete("u", { as: "none" })).toEqualTypeOf<
      Promise<Result<undefined, HttpError>>
    >();
  });

  it("lets a switch on kind cover every error", () => {
    const check = (error: HttpError): string => {
      switch (error.kind) {
        case "network":
        case "timeout":
        case "aborted":
        case "invalid":
          return error.url;
        case "status":
          return error.body;
        case "too-large":
        case "parse":
          return String(error.status);
        case "validation":
          return error.issues[0]?.message ?? "";
        default:
          return error satisfies never;
      }
    };
    expectTypeOf(check).returns.toEqualTypeOf<string>();
  });

  it("refuses json and body together, and a method on the shortcuts", () => {
    // @ts-expect-error: json and body can't be combined
    void request("https://example.com", { json: {}, body: "x" });
    // @ts-expect-error: get always sends GET
    void api.get("u", { method: "POST" });
  });
});

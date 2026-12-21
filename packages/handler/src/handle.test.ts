import { describe, expect, it, vi } from "vitest";
import { err, ok } from "@betterjs-dev/result";
import { boolean, number, object, string } from "@betterjs-dev/validation";
import { handle, reply, type StandardSchemaV1 } from "./index.js";

const URL_ = "https://example.com/lists/a/todos";

function post(
  body: string | Uint8Array | null,
  headers: Record<string, string> = { "content-type": "application/json" },
) {
  return new Request(URL_, { method: "POST", body, headers });
}

function json(value: unknown) {
  return post(JSON.stringify(value));
}

/** A body that arrives in chunks with no content-length, like a chunked upload. */
function streamed(chunks: string[]) {
  const bytes = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(bytes.encode(chunk));
      controller.close();
    },
  });
  return new Request(URL_, {
    method: "POST",
    body,
    headers: { "content-type": "application/json" },
    duplex: "half",
  } as RequestInit);
}

const Todo = object({ title: string(), done: boolean().optional() });

describe("successful responses", () => {
  it("sends ok(value) as 200 JSON", async () => {
    const res = await handle({}, () => ok({ id: 1 }))(new Request(URL_));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(await res.json()).toEqual({ id: 1 });
  });

  it("sends ok(undefined) as 204 with no body", async () => {
    const res = await handle({}, () => ok(undefined))(new Request(URL_));
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("sends a reply with its own status and headers", async () => {
    const res = await handle({}, () => ok(reply(201, { id: 2 }, { location: "/todos/2" })))(
      new Request(URL_),
    );
    expect(res.status).toBe(201);
    expect(res.headers.get("location")).toBe("/todos/2");
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(await res.json()).toEqual({ id: 2 });
  });

  it("sends a reply without data with no body", async () => {
    const res = await handle({}, () => ok(reply(202)))(new Request(URL_));
    expect(res.status).toBe(202);
    expect(res.headers.get("content-type")).toBeNull();
    expect(await res.text()).toBe("");
  });

  it("passes a Response through unchanged", async () => {
    const own = new Response("hi", { status: 302, headers: { location: "/" } });
    expect(await handle({}, () => ok(own))(new Request(URL_))).toBe(own);
  });
});

describe("input", () => {
  it("gives the function the checked body, keeping only declared keys", async () => {
    const fn = vi.fn((input: { body: unknown }) => ok(input.body));
    const res = await handle({ body: Todo }, fn)(json({ title: "milk", isAdmin: true }));
    expect(await res.json()).toEqual({ title: "milk" });
  });

  it("gives the function the original request", async () => {
    const request = new Request(URL_);
    let seen: Request | undefined;
    await handle({}, (input) => {
      seen = input.request;
      return ok(undefined);
    })(request);
    expect(seen).toBe(request);
  });

  it("does not read the body without a body schema", async () => {
    const request = json({ title: "milk" });
    await handle({}, () => ok(undefined))(request);
    expect(request.bodyUsed).toBe(false);
  });

  it("reads the query as strings, with repeated keys as arrays", async () => {
    let query: unknown;
    const schema: StandardSchemaV1<unknown, unknown> = {
      "~standard": { version: 1, vendor: "test", validate: (value) => ({ value }) },
    };
    await handle({ query: schema }, (input) => {
      query = input.query;
      return ok(undefined);
    })(new Request("https://example.com/?page=2&tag=a&tag=b"));
    expect(query).toEqual({ page: "2", tag: ["a", "b"] });
  });

  it("takes params from context.params", async () => {
    const res = await handle({ params: object({ list: string() }) }, ({ params }) => ok(params))(
      new Request(URL_),
      { params: { list: "groceries" } },
    );
    expect(await res.json()).toEqual({ list: "groceries" });
  });

  it("takes params from a promise in context.params (Next.js)", async () => {
    const res = await handle({ params: object({ list: string() }) }, ({ params }) => ok(params))(
      new Request(URL_),
      { params: Promise.resolve({ list: "groceries" }) },
    );
    expect(await res.json()).toEqual({ list: "groceries" });
  });

  it("takes params from request.params (Bun)", async () => {
    const request = Object.assign(new Request(URL_), { params: { list: "groceries" } });
    const res = await handle({ params: object({ list: string() }) }, ({ params }) => ok(params))(
      request,
      {},
    );
    expect(await res.json()).toEqual({ list: "groceries" });
  });

  it("supports schemas that validate asynchronously", async () => {
    const later: StandardSchemaV1<unknown, string> = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: async (value) =>
          typeof value === "string" ? { value } : { issues: [{ message: "nope" }] },
      },
    };
    const run = handle({ body: later }, ({ body }) => ok(body));
    expect(await (await run(json("x"))).json()).toBe("x");
    expect((await run(json(1))).status).toBe(400);
  });
});

describe("the body limit", () => {
  const big = () => json({ title: "x".repeat(2 * 1024 * 1024) });

  it("refuses a body over the default 1 MB", async () => {
    expect((await handle({ body: Todo }, () => ok(undefined))(big())).status).toBe(413);
  });

  it.each([Number.NaN, -1, Number(undefined)])(
    "answers 500 and reports a maxBytes of %s instead of reading the body",
    async (maxBytes) => {
      const onError = vi.fn();
      const request = big();
      const res = await handle({ body: Todo, maxBytes, onError }, () => ok(undefined))(request);
      expect(res.status).toBe(500);
      expect(request.bodyUsed).toBe(false);
      expect(onError).toHaveBeenCalledWith(expect.any(RangeError), request);
      expect(String(onError.mock.calls[0]?.[0])).toContain("maxBytes");
    },
  );

  it("treats a bad maxBytes as a setup error even for routes without a body", async () => {
    const res = await handle({ maxBytes: Number.NaN }, () => ok(1))(new Request(URL_));
    expect(res.status).toBe(500);
  });

  it("lets Infinity turn the limit off on purpose", async () => {
    const res = await handle({ body: Todo, maxBytes: Infinity }, () => ok(undefined))(big());
    expect(res.status).toBe(204);
  });
});

describe("bad requests", () => {
  const run = handle({ body: Todo, maxBytes: 64 }, () => ok(undefined));

  it("refuses a body that is not JSON with 415", async () => {
    const res = await run(post("title=milk", { "content-type": "text/plain" }));
    expect(res.status).toBe(415);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 415,
      title: "The body must be JSON",
      detail: "Send it with content-type: application/json.",
    });
  });

  it("accepts JSON media types with parameters and +json suffixes", async () => {
    const body = JSON.stringify({ title: "milk" });
    expect(
      (await run(post(body, { "content-type": "application/json; charset=utf-8" }))).status,
    ).toBe(204);
    expect((await run(post(body, { "content-type": "application/merge-patch+json" }))).status).toBe(
      204,
    );
  });

  it("refuses a body over the limit by its content-length with 413", async () => {
    const res = await run(json({ title: "x".repeat(100) }));
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({
      title: "The body is too large",
      detail: "The limit is 64 bytes.",
    });
  });

  it("refuses a streamed body over the limit while reading it", async () => {
    const res = await run(streamed(['{"title":"', "x".repeat(40), "x".repeat(40), '"}']));
    expect(res.status).toBe(413);
  });

  it("reads a streamed body under the limit", async () => {
    expect((await run(streamed(['{"title":', '"milk"}']))).status).toBe(204);
  });

  it("answers invalid JSON with 400", async () => {
    const res = await run(post("{title:"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 400,
      title: "The body is not valid JSON",
    });
  });

  it("answers bytes that are not UTF-8 with 400", async () => {
    const res = await run(post(new Uint8Array([0x22, 0xff, 0x22])));
    expect(res.status).toBe(400);
  });

  it("answers a missing body with 400", async () => {
    const res = await run(
      new Request(URL_, { method: "POST", headers: { "content-type": "application/json" } }),
    );
    expect(res.status).toBe(400);
  });

  it("lists every issue from params, query and body in one 400", async () => {
    const res = await handle(
      {
        params: object({ list: string() }),
        query: object({ page: string(), size: string() }),
        body: object({ title: string(), items: object({ count: number() }) }),
      },
      () => ok(undefined),
    )(
      new Request("https://example.com/?page=2", {
        method: "POST",
        body: JSON.stringify({ items: { count: "3" } }),
        headers: { "content-type": "application/json" },
      }),
      { params: { list: 7 } },
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 400,
      title: "The request is not valid",
      issues: [
        { in: "params", path: "list", message: "expected string, got number" },
        { in: "query", path: "size", message: "expected string, got undefined" },
        { in: "body", path: "title", message: "expected string, got undefined" },
        { in: "body", path: "items.count", message: 'expected number, got "3"' },
      ],
    });
  });
});

describe("errors from your code", () => {
  type Failure = "list-not-found" | "list-full";
  const errors = (error: Failure) =>
    error === "list-not-found"
      ? { status: 404, title: "No such list" }
      : { status: 409, title: "The list is full", detail: "A list holds 100 items." };

  it("maps a returned err to its status and title", async () => {
    const res = await handle({ errors }, () => err("list-full" as const))(new Request(URL_));
    expect(res.status).toBe(409);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 409,
      title: "The list is full",
      detail: "A list holds 100 items.",
    });
  });

  it("answers an err with no mapping with 500 and reports it", async () => {
    const onError = vi.fn();
    const request = new Request(URL_);
    const res = await handle({ onError }, () => err("boom"))(request);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 500,
      title: "Internal server error",
    });
    expect(onError).toHaveBeenCalledWith("boom", request);
  });

  it("answers a throw with 500 and keeps the message and stack out of the response", async () => {
    const onError = vi.fn();
    const failure = new Error("password=hunter2 at db.internal:5432");
    const res = await handle({ onError }, () => {
      throw failure;
    })(new Request(URL_));
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(text).not.toContain("hunter2");
    expect(text).not.toContain("db.internal");
    expect(text).not.toContain("at ");
    expect(onError).toHaveBeenCalledWith(failure, expect.any(Request));
  });

  it("answers a rejected promise with 500", async () => {
    const res = await handle({}, async () => {
      throw new Error("later");
    })(new Request(URL_));
    expect(res.status).toBe(500);
  });

  it("still answers 500 when onError itself throws", async () => {
    const res = await handle(
      {
        onError: () => {
          throw new Error("logger down");
        },
      },
      () => {
        throw new Error("boom");
      },
    )(new Request(URL_));
    expect(res.status).toBe(500);
  });

  it("answers 500 when a mapping gives a status that is not an error status", async () => {
    const onError = vi.fn();
    const res = await handle({ errors: () => ({ status: 200, title: "fine?" }), onError }, () =>
      err("x"),
    )(new Request(URL_));
    expect(res.status).toBe(500);
    expect(onError).toHaveBeenCalledWith(expect.any(RangeError), expect.any(Request));
  });

  it("answers 500 when the value cannot be sent as JSON", async () => {
    const onError = vi.fn();
    const res = await handle({ onError }, () => ok({ big: 1n }))(new Request(URL_));
    expect(res.status).toBe(500);
    expect(onError).toHaveBeenCalledOnce();
  });

  it("answers 500 when the function returns something that is not a Result", async () => {
    const onError = vi.fn();
    const fn = (() => ({ id: 1 })) as never;
    const res = await handle({ onError }, fn)(new Request(URL_));
    expect(res.status).toBe(500);
    expect(onError).toHaveBeenCalledWith(expect.any(TypeError), expect.any(Request));
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { number, object, string } from "@betterjs-dev/validation";
import { request, type HttpError, type StandardSchemaV1 } from "./index.js";

// A fake fetch that answers in turn. "hang" waits for the abort signal like a
// real fetch; "deaf" ignores it; an Error rejects; a function builds the answer.
type Answer = Response | "hang" | "deaf" | Error | ((init: RequestInit) => Response);

function fake(...answers: Answer[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = (url: string, init: RequestInit): Promise<Response> => {
    calls.push({ url, init });
    const answer = answers.shift() ?? new Response("{}");
    if (answer === "deaf") return new Promise<Response>(() => {});
    if (answer === "hang") {
      return new Promise<Response>((_, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    }
    if (answer instanceof Error) return Promise.reject(answer);
    return Promise.resolve(typeof answer === "function" ? answer(init) : answer);
  };
  return { fetch, calls };
}

const json = (value: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

// A body that sends `bytes` bytes and then never ends.
const endless = (bytes = 4) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(bytes));
      },
    }),
  );

// A body of `chunks` chunks of `size` bytes, with no content-length.
const chunked = (chunks: number, size: number) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < chunks; i++) controller.enqueue(new Uint8Array(size));
        controller.close();
      },
    }),
  );

const URL_ = "https://example.com/api/users";
const fast = { retry: { delay: 1 } } as const;

function failure<T>(result: { ok: true; value: T } | { ok: false; error: HttpError }): HttpError {
  if (result.ok) throw new Error(`expected an err, got ok: ${JSON.stringify(result.value)}`);
  return result.error;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("request: success", () => {
  it("GETs JSON and returns data, status, headers, url and attempts", async () => {
    const { fetch, calls } = fake(json({ id: 1 }, 200, { "x-trace": "abc" }));
    const result = await request(URL_, { fetch });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.data).toEqual({ id: 1 });
    expect(result.value.status).toBe(200);
    expect(result.value.headers.get("x-trace")).toBe("abc");
    expect(result.value.url).toBe(URL_);
    expect(result.value.attempts).toBe(1);
    expect(calls[0]?.init.method).toBe("GET");
  });

  it("upper-cases the method and asks for JSON by default", async () => {
    const { fetch, calls } = fake(json({}));
    await request(URL_, { fetch, method: "delete" });
    expect(calls[0]?.init.method).toBe("DELETE");
    expect(new Headers(calls[0]?.init.headers).get("accept")).toBe("application/json");
  });

  it("sends `json` as a JSON body with a content-type", async () => {
    const { fetch, calls } = fake(json({ id: 2 }, 201));
    await request(URL_, { fetch, method: "POST", json: { name: "Ada" } });
    expect(calls[0]?.init.body).toBe('{"name":"Ada"}');
    expect(new Headers(calls[0]?.init.headers).get("content-type")).toBe("application/json");
  });

  it("keeps a content-type the caller set", async () => {
    const { fetch, calls } = fake(json({}));
    await request(URL_, {
      fetch,
      method: "POST",
      json: {},
      headers: { "content-type": "application/merge-patch+json" },
    });
    expect(new Headers(calls[0]?.init.headers).get("content-type")).toBe(
      "application/merge-patch+json",
    );
  });

  it("passes `body` through as it is", async () => {
    const { fetch, calls } = fake(json({}));
    const form = new FormData();
    form.set("a", "1");
    await request(URL_, { fetch, method: "POST", body: form });
    expect(calls[0]?.init.body).toBe(form);
  });

  it("adds `query`, skipping undefined and keeping the URL's own query", async () => {
    const { fetch, calls } = fake(json({}));
    await request(`${URL_}?sort=name`, {
      fetch,
      query: { page: 2, active: true, q: "a b", skip: undefined },
    });
    expect(calls[0]?.url).toBe(`${URL_}?sort=name&page=2&active=true&q=a+b`);
  });

  it("passes other fetch options through `init`", async () => {
    const { fetch, calls } = fake(json({}));
    await request(URL_, { fetch, init: { credentials: "include", cache: "no-store" } });
    expect(calls[0]?.init.credentials).toBe("include");
    expect(calls[0]?.init.cache).toBe("no-store");
  });

  it("reads text, bytes or nothing with `as`", async () => {
    const { fetch } = fake(
      new Response("hello"),
      new Response(new Uint8Array([1, 2, 3])),
      new Response("ignored"),
    );
    const text = await request(URL_, { fetch, as: "text" });
    const bytes = await request(URL_, { fetch, as: "bytes" });
    const none = await request(URL_, { fetch, as: "none" });
    expect(text.ok && text.value.data).toBe("hello");
    expect(bytes.ok && [...bytes.value.data]).toEqual([1, 2, 3]);
    expect(none.ok && none.value.data).toBeUndefined();
  });

  it("gives undefined for an empty JSON body, such as a 204", async () => {
    const { fetch } = fake(new Response(null, { status: 204 }));
    const result = await request(URL_, { fetch });
    expect(result.ok && result.value).toMatchObject({ status: 204, data: undefined });
  });

  it("checks the body with a schema and returns its output", async () => {
    const User = object({ id: number(), name: string().transform((s) => s.toUpperCase()) });
    const { fetch } = fake(json({ id: 1, name: "ada" }));
    const result = await request(URL_, { fetch, schema: User });
    expect(result.ok && result.value.data).toEqual({ id: 1, name: "ADA" });
  });

  it("accepts any Standard Schema, including an async one", async () => {
    const Even: StandardSchemaV1<unknown, number> = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: async (value) =>
          typeof value === "number" && value % 2 === 0
            ? { value }
            : { issues: [{ message: "not even" }] },
      },
    };
    const { fetch } = fake(json(4), json(3));
    expect(await request(URL_, { fetch, schema: Even })).toMatchObject({
      ok: true,
      value: { data: 4 },
    });
    expect(failure(await request(URL_, { fetch, schema: Even }))).toMatchObject({
      kind: "validation",
      issues: [{ message: "not even" }],
    });
  });
});

describe("request: errors", () => {
  it("refuses a URL it can't resolve without calling fetch", async () => {
    const { fetch, calls } = fake();
    const error = failure(await request("/relative/path", { fetch }));
    expect(error).toMatchObject({ kind: "invalid", url: "/relative/path", method: "GET" });
    expect(calls).toHaveLength(0);
  });

  it("says so when there is no fetch to use", async () => {
    vi.stubGlobal("fetch", undefined);
    try {
      const error = failure(await request(URL_));
      expect(error).toMatchObject({ kind: "invalid", attempts: 0 });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("refuses both `json` and `body`", async () => {
    const { fetch, calls } = fake();
    const options = { fetch, json: {}, body: "x" } as unknown as Parameters<typeof request>[1];
    expect(failure(await request(URL_, options)).kind).toBe("invalid");
    expect(calls).toHaveLength(0);
  });

  it("refuses `json` that can't be serialized", async () => {
    const { fetch } = fake();
    const error = failure(await request(URL_, { fetch, method: "POST", json: { n: 1n } }));
    expect(error.kind).toBe("invalid");
  });

  it("refuses bad options", async () => {
    const { fetch } = fake();
    expect(failure(await request(URL_, { fetch, timeout: -1 })).kind).toBe("invalid");
    expect(failure(await request(URL_, { fetch, retry: { attempts: 0 } })).kind).toBe("invalid");
    expect(failure(await request(URL_, { fetch, maxBytes: -5 })).kind).toBe("invalid");
  });

  it("reports a rejected fetch as a network error with its cause", async () => {
    const cause = new TypeError("fetch failed");
    const { fetch } = fake(cause);
    const error = failure(await request(URL_, { fetch, retry: false }));
    expect(error).toEqual({ kind: "network", url: URL_, method: "GET", attempts: 1, cause });
  });

  it("reports a non-2xx answer with its status, headers and body", async () => {
    const { fetch } = fake(
      new Response("no such user", {
        status: 404,
        statusText: "Not Found",
        headers: { "x-trace": "t1" },
      }),
    );
    const error = failure(await request(URL_, { fetch }));
    expect(error).toMatchObject({
      kind: "status",
      status: 404,
      statusText: "Not Found",
      body: "no such user",
      attempts: 1,
    });
    expect(error.kind === "status" && error.headers.get("x-trace")).toBe("t1");
  });

  it("keeps only the first 2 KB of an error body", async () => {
    const { fetch } = fake(new Response("x".repeat(10_000), { status: 400 }));
    const error = failure(await request(URL_, { fetch }));
    expect(error.kind === "status" && error.body.length).toBe(2048);
  });

  it("reports a body that isn't JSON as a parse error", async () => {
    const { fetch } = fake(new Response("<html>oops</html>"));
    const error = failure(await request(URL_, { fetch }));
    expect(error).toMatchObject({ kind: "parse", status: 200 });
    expect(error.kind === "parse" && error.cause).toBeInstanceOf(SyntaxError);
  });

  it("reports schema issues with their paths", async () => {
    const User = object({ id: number(), name: string() });
    const { fetch } = fake(json({ id: "7" }));
    const error = failure(await request(URL_, { fetch, schema: User }));
    expect(error.kind).toBe("validation");
    if (error.kind !== "validation") return;
    expect(error.status).toBe(200);
    expect(error.issues.map((i) => [i.path?.join("."), i.message])).toEqual([
      ["id", 'expected number, got "7"'],
      ["name", "expected string, got undefined"],
    ]);
  });

  it("turns a schema that throws into a validation error", async () => {
    const Broken: StandardSchemaV1 = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: () => {
          throw new Error("schema bug");
        },
      },
    };
    const { fetch } = fake(json({}));
    const error = failure(await request(URL_, { fetch, schema: Broken }));
    expect(error).toMatchObject({ kind: "validation", issues: [{ message: "schema bug" }] });
  });

  it("refuses a body whose content-length is over maxBytes", async () => {
    const { fetch } = fake(new Response("x".repeat(100), { headers: { "content-length": "100" } }));
    const error = failure(await request(URL_, { fetch, maxBytes: 10, as: "text" }));
    expect(error).toMatchObject({ kind: "too-large", status: 200, limit: 10 });
  });

  it("stops reading a body that grows past maxBytes", async () => {
    const { fetch } = fake(chunked(5, 4));
    const error = failure(await request(URL_, { fetch, maxBytes: 10, as: "bytes" }));
    expect(error).toMatchObject({ kind: "too-large", limit: 10 });
  });

  it("reads a body of exactly maxBytes", async () => {
    const { fetch } = fake(chunked(2, 5));
    const result = await request(URL_, { fetch, maxBytes: 10, as: "bytes" });
    expect(result.ok && result.value.data.byteLength).toBe(10);
  });
});

describe("request: timeout", () => {
  it("aborts a request that hangs and reports a timeout", async () => {
    const { fetch, calls } = fake("hang");
    const error = failure(await request(URL_, { fetch, timeout: 20, retry: false }));
    expect(error).toMatchObject({ kind: "timeout", ms: 20, attempts: 1 });
    expect(calls[0]?.init.signal?.aborted).toBe(true);
  });

  it("covers reading the body too", async () => {
    const { fetch } = fake(endless());
    const error = failure(await request(URL_, { fetch, timeout: 20, retry: false, as: "text" }));
    expect(error.kind).toBe("timeout");
  });

  it("times out even when fetch ignores the signal", async () => {
    const { fetch } = fake("deaf");
    const error = failure(await request(URL_, { fetch, timeout: 20, retry: false }));
    expect(error.kind).toBe("timeout");
  });

  it("sets no timer when timeout is false", async () => {
    vi.useFakeTimers();
    let timers = -1;
    const { fetch } = fake((init) => {
      timers = vi.getTimerCount();
      void init;
      return json({ ok: 1 });
    });
    const result = await request(URL_, { fetch, timeout: false });
    expect(result.ok).toBe(true);
    expect(timers).toBe(0);
  });
});

describe("request: abort", () => {
  it("doesn't call fetch when the signal is already aborted", async () => {
    const { fetch, calls } = fake(json({}));
    const reason = new Error("user left");
    const error = failure(await request(URL_, { fetch, signal: AbortSignal.abort(reason) }));
    expect(error).toMatchObject({ kind: "aborted", reason });
    expect(calls).toHaveLength(0);
  });

  it("reports an abort during the request as aborted, not a timeout", async () => {
    const controller = new AbortController();
    const { fetch } = fake("hang");
    const pending = request(URL_, { fetch, signal: controller.signal, timeout: 1000 });
    setTimeout(() => controller.abort("stop"), 5);
    expect(failure(await pending)).toMatchObject({ kind: "aborted", reason: "stop" });
  });

  it("aborts while the body is being read", async () => {
    const controller = new AbortController();
    const { fetch } = fake(endless());
    const pending = request(URL_, { fetch, signal: controller.signal, as: "text" });
    setTimeout(() => controller.abort("stop"), 5);
    expect(failure(await pending).kind).toBe("aborted");
  });

  it("aborts during the wait between attempts and makes no more calls", async () => {
    const controller = new AbortController();
    const { fetch, calls } = fake(json({}, 503), json({}));
    const pending = request(URL_, {
      fetch,
      signal: controller.signal,
      retry: { delay: 1000 },
    });
    setTimeout(() => controller.abort("stop"), 20);
    expect(failure(await pending)).toMatchObject({ kind: "aborted", attempts: 1 });
    expect(calls).toHaveLength(1);
  });
});

describe("request: retries", () => {
  it("retries a GET once by default, then succeeds", async () => {
    const { fetch, calls } = fake(json({}, 503), json({ id: 1 }));
    const result = await request(URL_, { fetch, ...fast });
    expect(result.ok && result.value).toMatchObject({ data: { id: 1 }, attempts: 2 });
    expect(calls).toHaveLength(2);
  });

  it("gives up after the last attempt and says how many it made", async () => {
    const { fetch, calls } = fake(json({}, 500), json({}, 502), json({}));
    const error = failure(await request(URL_, { fetch, ...fast }));
    expect(error).toMatchObject({ kind: "status", status: 502, attempts: 2 });
    expect(calls).toHaveLength(2);
  });

  it("sends POST and PATCH once by default", async () => {
    for (const method of ["POST", "PATCH"]) {
      const { fetch, calls } = fake(json({}, 503), json({}));
      expect(failure(await request(URL_, { fetch, method, ...fast })).kind).toBe("status");
      expect(calls).toHaveLength(1);
    }
  });

  it("retries a POST when asked to", async () => {
    const { fetch, calls } = fake(json({}, 503), json({}, 201));
    const result = await request(URL_, { fetch, method: "POST", retry: { attempts: 2, delay: 1 } });
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(2);
  });

  it("retries network errors and timeouts", async () => {
    const { fetch, calls } = fake(new TypeError("reset"), "hang", json({ ok: 1 }));
    const result = await request(URL_, { fetch, timeout: 20, retry: { attempts: 3, delay: 1 } });
    expect(result.ok && result.value.attempts).toBe(3);
    expect(calls).toHaveLength(3);
  });

  it("doesn't retry a 404, a parse error or a validation error", async () => {
    const answers = [
      () => fake(json({}, 404), json({})),
      () => fake(new Response("not json"), json({})),
      () => fake(json("x"), json(1)),
    ];
    for (const make of answers) {
      const { fetch, calls } = make();
      await request(URL_, { fetch, schema: number(), retry: { attempts: 3, delay: 1 } });
      expect(calls).toHaveLength(1);
    }
  });

  it("makes one attempt when retry is false", async () => {
    const { fetch, calls } = fake(json({}, 503), json({}));
    await request(URL_, { fetch, retry: false });
    expect(calls).toHaveLength(1);
  });

  it("uses retryOn in place of the default rule", async () => {
    const { fetch, calls } = fake(json({}, 404), json({ found: true }));
    const result = await request(URL_, {
      fetch,
      retry: { delay: 1, retryOn: (error) => error.kind === "status" && error.status === 404 },
    });
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(2);
  });

  it("waits with backoff and jitter between 50% and 100% of the delay", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { fetch, calls } = fake(json({}, 503), json({}, 503), json({}));
    const pending = request(URL_, { fetch, retry: { attempts: 3, delay: 100 } });
    await vi.advanceTimersByTimeAsync(49);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    // second wait: 100 × 2 = 200, halved by the jitter = 100
    await vi.advanceTimersByTimeAsync(99);
    expect(calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(3);
    expect((await pending).ok).toBe(true);
  });

  it("caps each wait at maxDelay", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(1);
    const { fetch, calls } = fake(json({}, 503), json({}));
    const pending = request(URL_, { fetch, retry: { delay: 10_000, maxDelay: 300 } });
    await vi.advanceTimersByTimeAsync(299);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await pending;
  });

  it("follows Retry-After in seconds on a 429", async () => {
    vi.useFakeTimers();
    const { fetch, calls } = fake(json({}, 429, { "retry-after": "2" }), json({}));
    const pending = request(URL_, { fetch, retry: { delay: 1 } });
    await vi.advanceTimersByTimeAsync(1999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    expect((await pending).ok).toBe(true);
  });

  it("follows Retry-After as a date on a 503", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));
    const later = new Date("2026-12-20T12:00:03Z").toUTCString();
    const { fetch, calls } = fake(json({}, 503, { "retry-after": later }), json({}));
    const pending = request(URL_, { fetch, retry: { delay: 1 } });
    await vi.advanceTimersByTimeAsync(2999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await pending;
  });

  it("stops instead of waiting when Retry-After is longer than maxDelay", async () => {
    const { fetch, calls } = fake(json({}, 503, { "retry-after": "120" }), json({}));
    const error = failure(await request(URL_, { fetch, retry: { delay: 1 } }));
    expect(error).toMatchObject({ kind: "status", status: 503, attempts: 1 });
    expect(calls).toHaveLength(1);
  });
});

describe("request: cleanup", () => {
  it("leaves no timers behind after a success, a failure or an abort", async () => {
    vi.useFakeTimers();
    const ok = fake(json({}));
    await request(URL_, { fetch: ok.fetch });
    expect(vi.getTimerCount()).toBe(0);

    const bad = fake(json({}, 404));
    await request(URL_, { fetch: bad.fetch });
    expect(vi.getTimerCount()).toBe(0);

    const hung = fake("hang");
    const controller = new AbortController();
    const pending = request(URL_, { fetch: hung.fetch, signal: controller.signal });
    controller.abort();
    await pending;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("removes its listener from the caller's signal", async () => {
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, "removeEventListener");
    const { fetch } = fake(json({}));
    await request(URL_, { fetch, signal: controller.signal });
    expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
  });
});

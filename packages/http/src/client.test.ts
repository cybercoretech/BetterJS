import { describe, expect, it } from "vitest";
import { number, object } from "@betterjs-dev/validation";
import { createClient } from "./index.js";

function fake(status = 200, body: unknown = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  };
  return { fetch, calls };
}

describe("createClient: URLs", () => {
  it("joins paths onto baseUrl whatever the slashes", async () => {
    for (const [base, path] of [
      ["https://example.com/api", "users/1"],
      ["https://example.com/api/", "users/1"],
      ["https://example.com/api", "/users/1"],
      ["https://example.com/api/", "/users/1"],
    ] as const) {
      const { fetch, calls } = fake();
      await createClient({ baseUrl: base, fetch }).get(path);
      expect(calls[0]?.url, `${base} + ${path}`).toBe("https://example.com/api/users/1");
    }
  });

  it("allows a full URL on the same origin", async () => {
    const { fetch, calls } = fake();
    await createClient({ baseUrl: "https://example.com/api/", fetch }).get(
      "https://example.com/health",
    );
    expect(calls[0]?.url).toBe("https://example.com/health");
  });

  it("refuses to send its headers to another origin", async () => {
    const { fetch, calls } = fake();
    const api = createClient({
      baseUrl: "https://example.com/api/",
      headers: { authorization: "Bearer secret" },
      fetch,
    });
    const result = await api.get("https://evil.example/steal");
    expect(result).toMatchObject({ ok: false, error: { kind: "invalid" } });
    expect(calls).toHaveLength(0);
  });

  it("keeps a protocol-relative path on its own origin", async () => {
    const { fetch, calls } = fake();
    await createClient({ baseUrl: "https://example.com/api/", fetch }).get("//evil.example/x");
    expect(new URL(calls[0]?.url ?? "").origin).toBe("https://example.com");
  });

  it("reports a baseUrl it can't parse on each request", async () => {
    const { fetch, calls } = fake();
    const result = await createClient({ baseUrl: "not a url", fetch }).get("x");
    expect(result).toMatchObject({
      ok: false,
      error: { kind: "invalid", url: "x", method: "GET" },
    });
    expect(calls).toHaveLength(0);
  });

  it("goes to another origin with allowOtherOrigin", async () => {
    const { fetch, calls } = fake();
    await createClient({ baseUrl: "https://example.com/", fetch }).get("https://cdn.example/a", {
      allowOtherOrigin: true,
    });
    expect(calls[0]?.url).toBe("https://cdn.example/a");
  });
});

describe("createClient: defaults", () => {
  it("merges its headers under the request's own", async () => {
    const { fetch, calls } = fake();
    const api = createClient({
      baseUrl: "https://example.com/",
      headers: { authorization: "Bearer a", "x-app": "web" },
      fetch,
    });
    await api.get("me", { headers: { authorization: "Bearer b" } });
    const headers = new Headers(calls[0]?.init.headers);
    expect(headers.get("authorization")).toBe("Bearer b");
    expect(headers.get("x-app")).toBe("web");
  });

  it("applies its retry defaults, and a request can turn them off", async () => {
    const api = (f: ReturnType<typeof fake>) =>
      createClient({
        baseUrl: "https://example.com/",
        fetch: f.fetch,
        retry: { attempts: 3, delay: 1 },
      });
    const a = fake(503);
    await api(a).get("x");
    expect(a.calls).toHaveLength(3);
    const b = fake(503);
    await api(b).get("x", { retry: false });
    expect(b.calls).toHaveLength(1);
    const c = fake(503);
    await api(c).get("x", { retry: { attempts: 2 } });
    expect(c.calls).toHaveLength(2);
  });
});

describe("createClient: methods", () => {
  it("get returns just the body, checked by the schema", async () => {
    const { fetch } = fake(200, { id: 7 });
    const api = createClient({ baseUrl: "https://example.com/", fetch });
    expect(await api.get("users/7", { schema: object({ id: number() }) })).toEqual({
      ok: true,
      value: { id: 7 },
    });
  });

  it("post, put, patch and delete send their method", async () => {
    const { fetch, calls } = fake();
    const api = createClient({ baseUrl: "https://example.com/", fetch });
    await api.post("a", { json: { n: 1 } });
    await api.put("a", { json: { n: 2 } });
    await api.patch("a", { json: { n: 3 } });
    await api.delete("a");
    expect(calls.map((c) => c.init.method)).toEqual(["POST", "PUT", "PATCH", "DELETE"]);
    expect(calls[0]?.init.body).toBe('{"n":1}');
  });

  it("request returns the full response", async () => {
    const { fetch } = fake(201, { id: 1 });
    const api = createClient({ baseUrl: "https://example.com/", fetch });
    const result = await api.request("a", { method: "POST", json: {} });
    expect(result.ok && result.value).toMatchObject({ status: 201, data: { id: 1 }, attempts: 1 });
  });
});

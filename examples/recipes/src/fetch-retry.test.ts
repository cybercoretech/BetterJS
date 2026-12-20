import { describe, expect, it } from "vitest";
import { HttpError, getJson } from "./fetch-retry.js";

// A fake fetch that answers with the given statuses in turn.
function fakeFetch(...answers: (number | "hang")[]) {
  const calls: string[] = [];
  const fetch = (url: string) => {
    calls.push(url);
    const next = answers.shift() ?? 200;
    if (next === "hang") return new Promise<Response>(() => {});
    return Promise.resolve(new Response(JSON.stringify({ n: calls.length }), { status: next }));
  };
  return { fetch, calls };
}

const fast = { delay: 1, timeoutMs: 50 };

describe("getJson", () => {
  it("retries server errors and returns the body", async () => {
    const { fetch, calls } = fakeFetch(503, 502, 200);
    expect(await getJson("/api", { fetch, ...fast })).toEqual({ ok: true, value: { n: 3 } });
    expect(calls).toHaveLength(3);
  });

  it("does not retry a 404", async () => {
    const { fetch, calls } = fakeFetch(404);
    const result = await getJson("/missing", { fetch, ...fast });
    expect(!result.ok && result.error).toBeInstanceOf(HttpError);
    expect(!result.ok && (result.error as HttpError).status).toBe(404);
    expect(calls).toHaveLength(1);
  });

  it("gives up after three attempts", async () => {
    const { fetch, calls } = fakeFetch(500, 500, 500, 200);
    const result = await getJson("/api", { fetch, ...fast });
    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(3);
  });

  it("treats a hung request as a failure and retries it", async () => {
    const { fetch, calls } = fakeFetch("hang", 200);
    expect(await getJson("/api", { fetch, ...fast })).toEqual({ ok: true, value: { n: 2 } });
    expect(calls).toHaveLength(2);
  });
});

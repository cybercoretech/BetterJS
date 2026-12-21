import { describe, expect, it } from "vitest";
import { loadUser } from "./safe-path.js";

type Answer = [number, unknown] | "hang" | "drop";

/** A fake fetch that answers from a list, one answer per call; the last one repeats. */
function answers(...list: [Answer, ...Answer[]]) {
  let call = 0;
  const fetch = (_url: string, init: RequestInit): Promise<Response> => {
    const next = list[Math.min(call++, list.length - 1)] ?? list[0];
    if (next === "drop") return Promise.reject(new TypeError("network error"));
    if (next === "hang") {
      // waits until the client aborts it, like a real fetch
      return new Promise((_, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    }
    return Promise.resolve(new Response(JSON.stringify(next[1]), { status: next[0] }));
  };
  return { fetch, calls: () => call };
}

const options = { timeoutMs: 20, delay: 1 };
const URL_ = "GET https://example.com/api/users/7";

describe("the launch post example", () => {
  it("fetches, validates and shapes a user", async () => {
    const api = answers([200, { id: 7, name: "Ada Lovelace", email: "ada@example.com" }]);
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: true,
      value: { id: 7, name: "Ada Lovelace", initials: "AL" },
    });
  });

  it("rides out a dropped connection and a hung request", async () => {
    const api = answers("drop", "hang", [200, { id: 7, name: "Ada", email: "a@b.c" }]);
    const user = await loadUser(7, { ...options, fetch: api.fetch });
    expect(user.ok).toBe(true);
    expect(api.calls()).toBe(3);
  });

  it("does not retry a 404, and says what went wrong", async () => {
    const api = answers([404, {}]);
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: false,
      error: `user 7: ${URL_} answered 404`,
    });
    expect(api.calls()).toBe(1);
  });

  it("reports every problem with a bad payload", async () => {
    const api = answers([200, { id: "7", name: "" }]);
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: false,
      error: `user 7: ${URL_}: the body failed validation: id: expected number, got "7"; name: must not be empty; email: expected string, got undefined`,
    });
  });

  it("gives up after three attempts", async () => {
    const api = answers("drop");
    const user = await loadUser(7, { ...options, fetch: api.fetch });
    expect(user).toEqual({
      ok: false,
      error: `user 7: ${URL_} failed: network error (3 attempts)`,
    });
    expect(api.calls()).toBe(3);
  });
});

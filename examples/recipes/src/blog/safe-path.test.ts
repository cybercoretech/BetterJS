import { describe, expect, it } from "vitest";
import { loadUser } from "./safe-path.js";

const json = (status: number, body: unknown) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

/** A fake fetch that answers from a list, one response per call; the last one repeats. */
function answers(...responses: [Response | "hang" | "drop", ...(Response | "hang" | "drop")[]]) {
  let call = 0;
  const fetch = (): Promise<Response> => {
    const next = responses[Math.min(call++, responses.length - 1)] ?? responses[0];
    if (next === "drop") return Promise.reject(new TypeError("network error"));
    if (next === "hang") return new Promise<Response>(() => {}); // never answers
    return Promise.resolve(next);
  };
  return { fetch, calls: () => call };
}

const options = { timeoutMs: 20, delay: 1 };

describe("the launch post example", () => {
  it("fetches, validates and shapes a user", async () => {
    const api = answers(json(200, { id: 7, name: "Ada Lovelace", email: "ada@example.com" }));
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: true,
      value: { id: 7, name: "Ada Lovelace", initials: "AL" },
    });
  });

  it("rides out a dropped connection and a hung request", async () => {
    const api = answers("drop", "hang", json(200, { id: 7, name: "Ada", email: "a@b.c" }));
    const user = await loadUser(7, { ...options, fetch: api.fetch });
    expect(user.ok).toBe(true);
    expect(api.calls()).toBe(3);
  });

  it("does not retry a 404, and says what went wrong", async () => {
    const api = answers(json(404, {}));
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: false,
      error: "user 7: not found (404)",
    });
    expect(api.calls()).toBe(1);
  });

  it("reports every problem with a bad payload", async () => {
    const api = answers(json(200, { id: "7", name: "" }));
    expect(await loadUser(7, { ...options, fetch: api.fetch })).toEqual({
      ok: false,
      error:
        'user 7: id: expected number, got "7"; name: must not be empty; email: expected string, got undefined',
    });
  });

  it("gives up after three attempts", async () => {
    const api = answers("drop");
    const user = await loadUser(7, { ...options, fetch: api.fetch });
    expect(user).toEqual({ ok: false, error: "user 7: network error" });
    expect(api.calls()).toBe(3);
  });
});

import { describe, expect, it } from "vitest";
import { message, todoApi } from "./call-api.js";

// A fake fetch that answers in turn: a status and body, "drop" for a network
// failure, or "hang" for a request that waits until it is aborted.
function server(...answers: ([number, unknown] | "drop" | "hang")[]) {
  const calls: { method: string; body: unknown }[] = [];
  const fetch = (_url: string, init: RequestInit): Promise<Response> => {
    calls.push({ method: String(init.method), body: init.body });
    const answer = answers.shift() ?? [200, []];
    if (answer === "drop") return Promise.reject(new TypeError("fetch failed"));
    if (answer === "hang") {
      return new Promise((_, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    }
    return Promise.resolve(new Response(JSON.stringify(answer[1]), { status: answer[0] }));
  };
  return { fetch, calls };
}

const todo = { id: 1, title: "Write the recipe", done: false };

describe("call an API", () => {
  it("lists todos, checked and typed by the schema", async () => {
    const { fetch } = server([200, [todo]]);
    expect(await todoApi({ fetch }).list()).toEqual({ ok: true, value: [todo] });
  });

  it("retries a GET after a 503", async () => {
    const { fetch, calls } = server([503, {}], [200, [todo]]);
    expect((await todoApi({ fetch, retryDelay: 1 }).list()).ok).toBe(true);
    expect(calls).toHaveLength(2);
  });

  it("sends a POST once, even when it fails", async () => {
    const { fetch, calls } = server([503, {}], [201, todo]);
    const added = await todoApi({ fetch, retryDelay: 1 }).add("Write the recipe");
    expect(!added.ok && message(added.error)).toBe("The server had a problem. Try again.");
    expect(calls).toEqual([{ method: "POST", body: '{"title":"Write the recipe"}' }]);
  });

  it("explains each kind of failure in words for the user", async () => {
    const cases: [Parameters<typeof server>[0], string][] = [
      [[404, {}], "Not found."],
      [[403, {}], "The server refused the request (403)."],
      ["drop", "Can't reach the server. Check your connection."],
      [[200, [{ id: "1" }]], "The server sent something unexpected."],
    ];
    for (const [answer, text] of cases) {
      const { fetch } = server(answer, answer);
      const result = await todoApi({ fetch, retryDelay: 1 }).list();
      expect(!result.ok && message(result.error)).toBe(text);
    }
  });

  it("gives up on a request that hangs", async () => {
    const { fetch } = server("hang", "hang");
    const result = await todoApi({ fetch, timeout: 20, retryDelay: 1 }).list();
    expect(!result.ok && message(result.error)).toBe(
      "Can't reach the server. Check your connection.",
    );
  });
});

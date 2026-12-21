import { describe, expect, it } from "vitest";
import { todoRoutes, type Todo } from "./api-route.js";

const URL_ = "https://example.com/todos";

function post(body: unknown) {
  return new Request(URL_, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

describe("write an API route", () => {
  it("creates a todo: 201, the todo, and where to find it", async () => {
    const { create } = todoRoutes();
    const res = await create(post({ title: "Write the recipe" }));
    expect(res.status).toBe(201);
    expect(res.headers.get("location")).toBe("/todos/1");
    expect(await res.json()).toEqual({ id: "1", title: "Write the recipe", done: false });
  });

  it("answers a body that fails the schema with 400 and every issue", async () => {
    const res = await todoRoutes().create(post({ done: "yes" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      title: "The request is not valid",
      issues: [
        { in: "body", path: "title", message: "expected string, got undefined" },
        { in: "body", path: "done", message: "expected boolean, got string" },
      ],
    });
  });

  it("answers a full list with 409, from the errors mapping", async () => {
    const { create } = todoRoutes({ limit: 1 });
    await create(post({ title: "one" }));
    const res = await create(post({ title: "two" }));
    expect(res.status).toBe(409);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      status: 409,
      title: "The list is full",
      detail: "A list holds 1 todos.",
    });
  });

  it("reads a todo by the id in the route, or answers 404", async () => {
    const { create, read } = todoRoutes();
    await create(post({ title: "milk" }));
    const found = await read(new Request(`${URL_}/1`), { params: { id: "1" } });
    expect(await found.json()).toEqual({ id: "1", title: "milk", done: false });
    const missing = await read(new Request(`${URL_}/9`), { params: { id: "9" } });
    expect(missing.status).toBe(404);
  });

  it("turns a crash into a 500 that keeps the details for the log only", async () => {
    class BrokenStore extends Map<string, Todo> {
      override set(): this {
        throw new Error("disk full at /var/lib/todos");
      }
    }
    const logged: unknown[] = [];
    const { create } = todoRoutes({ store: new BrokenStore(), log: (error) => logged.push(error) });
    const res = await create(post({ title: "milk" }));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("disk full");
    expect(logged).toEqual([new Error("disk full at /var/lib/todos")]);
  });
});

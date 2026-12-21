import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { err, ok } from "@betterjs-dev/result";
import { object, string } from "@betterjs-dev/validation";
import { handle, reply } from "./index.js";

// One check over real sockets: node:http, bridged to a web Request the way
// server adapters do, and the real global fetch as the client. Test-only:
// the package itself imports nothing from Node.
const createTodo = handle(
  {
    body: object({ title: string() }),
    errors: (error: "duplicate") => ({ status: 409, title: `That todo is a ${error}` }),
  },
  ({ body }) => (body.title === "milk" ? err("duplicate") : ok(reply(201, { title: body.title }))),
);

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: req.method === "GET" ? null : (Readable.toWeb(req) as ReadableStream),
      duplex: "half",
    } as RequestInit);
    const response = await createTodo(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

function send(body: string) {
  return fetch(base, { method: "POST", body, headers: { "content-type": "application/json" } });
}

describe("behind a real server", () => {
  it("creates, refuses and rejects over the wire", async () => {
    const created = await send('{"title":"eggs"}');
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ title: "eggs" });

    const duplicate = await send('{"title":"milk"}');
    expect(duplicate.status).toBe(409);
    expect(duplicate.headers.get("content-type")).toBe("application/problem+json");

    const invalid = await send("{}");
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({
      issues: [{ in: "body", path: "title", message: "expected string, got undefined" }],
    });
  });
});

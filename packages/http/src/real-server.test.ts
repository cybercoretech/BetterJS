import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { number, object } from "@betterjs-dev/validation";
import { createClient } from "./index.js";

// One check against a real server and the real global fetch, to prove the
// fakes in the other tests behave like the real thing. Test-only: the
// package itself imports nothing from Node.
let server: Server;
let base: string;
let hits = 0;

beforeAll(async () => {
  server = createServer((req, res) => {
    hits++;
    if (req.url === "/flaky" && hits === 1) {
      res.writeHead(503).end("busy");
    } else if (req.url === "/slow") {
      setTimeout(() => res.end("{}"), 2000).unref();
    } else {
      res.writeHead(200, { "content-type": "application/json" }).end('{"id":7}');
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

describe("against a real server", () => {
  it("retries a 503, then reads and checks the body", async () => {
    const api = createClient({ baseUrl: base, retry: { delay: 1 } });
    expect(await api.get("flaky", { schema: object({ id: number() }) })).toEqual({
      ok: true,
      value: { id: 7 },
    });
  });

  it("aborts a slow answer at the timeout", async () => {
    const api = createClient({ baseUrl: base, timeout: 50, retry: false });
    expect(await api.get("slow")).toMatchObject({ ok: false, error: { kind: "timeout", ms: 50 } });
  });
});

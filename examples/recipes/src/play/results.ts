/**
 * Results instead of exceptions
 */
import { err, map, match, ok, type Result } from "@betterjs-dev/result";

function parsePort(text: string): Result<number, string> {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? ok(n) : err(`not a port: ${text}`);
}

for (const input of ["8080", "http"]) {
  const next = map(parsePort(input), (port) => port + 1);
  console.log(match(next, { ok: (n) => `next port is ${n}`, err: (message) => message }));
}

// A Result is a plain object: easy to log, store or send.
console.log(parsePort("http"));

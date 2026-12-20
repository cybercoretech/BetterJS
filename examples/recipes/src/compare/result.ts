import { err, map, match, ok, type Result } from "@betterjs-dev/result";

export function parsePort(text: string): Result<number, string> {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? ok(n) : err(`not a port: ${text}`);
}

export const nextPort = (text: string) =>
  match(
    map(parsePort(text), (port) => port + 1),
    {
      ok: (next) => `next port is ${next}`,
      err: (message) => message,
    },
  );

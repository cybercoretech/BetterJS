import { andThen, err, mapErr, ok, tryCatch, type Result } from "@betterjs-dev/result";

export type Config = { port: number };

export function parseConfig(text: string): Result<Config, string> {
  const data = mapErr(
    tryCatch(() => JSON.parse(text) as unknown),
    () => "config is not valid JSON",
  );
  return andThen(data, (value) => {
    const port = (value as { port?: unknown }).port;
    if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) {
      return err("port must be a whole number from 1 to 65535");
    }
    return ok({ port });
  });
}

export type Config = { port: number };

export function parseConfig(text: string): Config {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("config is not valid JSON");
  }
  const port = (data as { port?: unknown }).port;
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("port must be a whole number from 1 to 65535");
  }
  return { port };
}

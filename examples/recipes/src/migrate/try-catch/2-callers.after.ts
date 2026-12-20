import { match } from "@betterjs-dev/result";
import { parseConfig } from "./1-throwing-function.after.js";

export function describeConfig(text: string): string {
  return match(parseConfig(text), {
    ok: (config) => `listening on ${config.port}`,
    err: (message) => `not starting: ${message}`, // message is a string
  });
}

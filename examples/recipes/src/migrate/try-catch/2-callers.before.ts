import { parseConfig } from "./1-throwing-function.before.js";

export function describeConfig(text: string): string {
  try {
    const config = parseConfig(text);
    return `listening on ${config.port}`;
  } catch (error) {
    // `error` is unknown: it could be anything that was thrown.
    return `not starting: ${(error as Error).message}`;
  }
}

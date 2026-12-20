import { all } from "@betterjs-dev/result";
import { parseConfig } from "./1-throwing-function.after.js";

export function parseAll(texts: readonly string[]) {
  const ports: number[] = [];
  const problems: string[] = [];
  texts.map(parseConfig).forEach((result, i) => {
    if (result.ok) ports.push(result.value.port);
    else problems.push(`#${i + 1}: ${result.error}`);
  });
  return { ports, problems };
}

/** All configs, or the first problem. */
export const parseAllOrNothing = (texts: readonly string[]) => all(texts.map(parseConfig));

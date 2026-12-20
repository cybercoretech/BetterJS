import { parseConfig } from "./1-throwing-function.before.js";

export function parseAll(texts: readonly string[]) {
  const ports: number[] = [];
  const problems: string[] = [];
  texts.forEach((text, i) => {
    try {
      ports.push(parseConfig(text).port);
    } catch (error) {
      problems.push(`#${i + 1}: ${(error as Error).message}`);
    }
  });
  return { ports, problems };
}

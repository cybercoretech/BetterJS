/**
 * Read a config file that might be broken
 *
 * A config file can fail in two ways: it is not JSON at all, or it is JSON
 * with the wrong fields. `tryCatch` turns the first failure into a value and
 * `safeParse` the second, and `andThen` chains them, so the code reads top to
 * bottom with no try/catch. Every wrong field is reported at once, instead of
 * one per restart.
 */
import { andThen, mapErr, tryCatch, type Result } from "@betterjs-dev/result";
import { boolean, number, object, string, type Infer } from "@betterjs-dev/validation";

const Config = object({
  host: string(),
  port: number().refine((n) => Number.isInteger(n) && n >= 1 && n <= 65535, "must be 1–65535"),
  debug: boolean().optional(),
});

export type Config = Infer<typeof Config>;

export function loadConfig(text: string): Result<Config, string> {
  const json = mapErr(
    tryCatch(() => JSON.parse(text) as unknown),
    (error) => `config is not valid JSON: ${(error as Error).message}`,
  );

  return andThen(json, (value) =>
    mapErr(Config.safeParse(value), (error) => {
      const fields = error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
      return `config is invalid: ${fields.join("; ")}`;
    }),
  );
}

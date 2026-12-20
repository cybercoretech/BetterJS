import { User } from "./1-schema.js";

/** One message per field, keyed by its path ("tags.1"), for a form. */
export function fieldErrors(input: unknown): Record<string, string> {
  const result = User.safeParse(input);
  if (result.ok) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
  );
}

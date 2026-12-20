import { User } from "./1-schema.js";

export function signUp(input: unknown): string {
  const result = User.safeParse(input);
  if (!result.ok) return `could not sign up: ${result.error.issues.length} problems`;
  return `welcome, ${result.value.name}`;
}

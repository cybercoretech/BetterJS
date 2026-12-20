import { number, object, string } from "@betterjs-dev/validation";

const User = object({
  name: string(),
  age: number().refine((n) => n >= 0, "must be 0 or more"),
});

export function checkUser(input: unknown) {
  const result = User.safeParse(input);
  return result.ok ? `hello ${result.value.name}` : result.error.issues.map((i) => i.message);
}

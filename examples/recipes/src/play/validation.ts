/**
 * Validate unknown data
 */
import { number, object, string } from "@betterjs-dev/validation";

const User = object({
  name: string(),
  age: number().refine((n) => n >= 0, "must be 0 or more"),
});

console.log(User.safeParse({ name: "Ada", age: 36 }));

// Every problem is reported, not only the first.
const bad = User.safeParse({ name: 1, age: -1 });
if (!bad.ok) console.log(bad.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));

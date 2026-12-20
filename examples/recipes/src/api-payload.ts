/**
 * Validate an API request and report every problem
 *
 * The request body is `unknown` until it is checked. One validator both
 * checks it and gives you its TypeScript type, so the two can't drift apart.
 * When it fails, the response lists one message per field, which is the shape
 * most form libraries expect. `Brand` marks the email as checked: a plain
 * string can't be passed where an `Email` is required.
 */
import { match } from "@betterjs-dev/result";
import type { Brand } from "@betterjs-dev/types";
import {
  literal,
  number,
  object,
  string,
  union,
  type Infer,
  type ValidationIssue,
} from "@betterjs-dev/validation";

export type Email = Brand<string, "Email">;

const Signup = object({
  email: string()
    .refine((s) => /^[^@\s]+@[^@\s]+$/.test(s), "must be an email address")
    .transform((s) => s as Email),
  age: number().refine((n) => n >= 13, "must be 13 or older"),
  plan: union([literal("free"), literal("pro")]),
});

export type Signup = Infer<typeof Signup>;

export type SignupResponse =
  { status: 201; body: Signup } | { status: 422; body: { errors: Record<string, string> } };

/** The first message for each field, keyed by its path. */
function byField(issues: readonly ValidationIssue[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[issue.path.join(".") || "(body)"] ??= issue.message;
  return errors;
}

export function handleSignup(body: unknown): SignupResponse {
  return match(Signup.safeParse(body), {
    ok: (user): SignupResponse => ({ status: 201, body: user }),
    err: (error): SignupResponse => ({ status: 422, body: { errors: byField(error.issues) } }),
  });
}

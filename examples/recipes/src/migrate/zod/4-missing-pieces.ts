import { literal, string, union, unknown } from "@betterjs-dev/validation";

// z.email()
export const Email = string().refine(
  (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s),
  "not an email address",
);

// z.string().min(3)
export const Username = string().refine((s) => s.length >= 3, "at least 3 characters");

// z.enum(["free", "pro"])
export const Plan = union([literal("free"), literal("pro")]);

// z.coerce.number().int()
export const Port = unknown()
  .transform((v) => Number(v))
  .refine(Number.isInteger, "expected a whole number");

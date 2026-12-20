import { safeRetry, withTimeout } from "@betterjs-dev/async";
import { andThen, map, mapErr, type Result } from "@betterjs-dev/result";
import { ValidationError, number, object, string } from "@betterjs-dev/validation";

const User = object({
  id: number(),
  name: string().refine((s) => s.length > 0, "must not be empty"),
  email: string(),
});

class NotFound extends Error {}

type Fetch = (url: string) => Promise<Response>;
type Options = { fetch?: Fetch; timeoutMs?: number; delay?: number };
type Profile = { id: number; name: string; initials: string };

export async function loadUser(
  id: number,
  { fetch: get = fetch, timeoutMs = 5000, delay = 200 }: Options = {},
): Promise<Result<Profile, string>> {
  // 1. Fetch: up to three attempts, each with its own deadline. A 404 isn't retried.
  const body = await safeRetry(
    async () => {
      const res = await withTimeout(get(`/api/users/${id}`), timeoutMs);
      if (res.status === 404) throw new NotFound("not found (404)");
      return (await res.json()) as unknown;
    },
    { attempts: 3, delay, shouldRetry: (error) => !(error instanceof NotFound) },
  );

  // 2. Validate, then 3. shape. Each step runs only on the ok track.
  const user = andThen(body, (json) => User.safeParse(json));
  const profile = map(user, (u) => ({ ...pick(u), initials: initials(u.name) }));

  // One error type for the caller: a readable message.
  return mapErr(profile, (error) => `user ${id}: ${explain(error)}`);
}

const pick = ({ id, name }: { id: number; name: string }) => ({ id, name });

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

function explain(error: unknown): string {
  if (error instanceof ValidationError)
    return error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  return error instanceof Error ? error.message : String(error);
}

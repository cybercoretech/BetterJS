import { createClient, formatError, type Fetch } from "@betterjs-dev/http";
import { map, mapErr, type Result } from "@betterjs-dev/result";
import { number, object, string } from "@betterjs-dev/validation";

const User = object({
  id: number(),
  name: string().refine((s) => s.length > 0, "must not be empty"),
  email: string(),
});

type Options = { fetch?: Fetch; timeoutMs?: number; delay?: number };
type Profile = { id: number; name: string; initials: string };

export async function loadUser(
  id: number,
  { fetch, timeoutMs = 5000, delay = 200 }: Options = {},
): Promise<Result<Profile, string>> {
  const api = createClient({
    baseUrl: "https://example.com/api/",
    timeout: timeoutMs, // each attempt's deadline; a request that hangs is aborted
    retry: { attempts: 3, delay }, // network errors, timeouts and 5xx; never a 404
    ...(fetch ? { fetch } : {}),
  });

  // 1. Fetch and validate: the schema checks the JSON and gives it its type.
  const user = await api.get(`users/${id}`, { schema: User });

  // 2. Shape. It runs only on the ok track.
  const profile = map(user, (u) => ({ id: u.id, name: u.name, initials: initials(u.name) }));

  // One error type for the caller: a readable message.
  return mapErr(profile, (error) => `user ${id}: ${formatError(error)}`);
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

/**
 * Call an API without try/catch
 *
 * `@betterjs-dev/http` wraps `fetch` so every call returns a `Result`. A
 * client holds what every request shares: the base URL, a timeout that
 * aborts a request that hangs, and retries. Retries apply only where they are
 * safe: a GET is tried twice, a POST is sent once.
 *
 * The schema checks the answer and gives the data its type. When something
 * goes wrong, the error says which kind of failure it was, so one `switch`
 * can turn each kind into a message for the user. "Fetch with retries and a
 * timeout" builds the same retries and timeouts by hand.
 */
import { createClient, type Fetch, type HttpError } from "@betterjs-dev/http";
import { array, boolean, number, object, string, type Infer } from "@betterjs-dev/validation";

const Todo = object({ id: number(), title: string(), done: boolean() });
export type Todo = Infer<typeof Todo>;

export interface TodoApiOptions {
  /** Defaults to the global `fetch`; tests pass a fake. */
  fetch?: Fetch;
  /** Deadline for each attempt, in milliseconds. */
  timeout?: number;
  /** Wait before a retry, in milliseconds. */
  retryDelay?: number;
}

export function todoApi({ fetch, timeout = 5000, retryDelay = 200 }: TodoApiOptions = {}) {
  const api = createClient({
    baseUrl: "https://example.com/api/",
    timeout,
    retry: { delay: retryDelay },
    ...(fetch ? { fetch } : {}),
  });
  return {
    list: () => api.get("todos", { schema: array(Todo) }),
    add: (title: string) => api.post("todos", { json: { title }, schema: Todo }),
  };
}

/** What to tell the user for each kind of failure. */
export function message(error: HttpError): string {
  switch (error.kind) {
    case "status":
      if (error.status === 404) return "Not found.";
      if (error.status >= 500) return "The server had a problem. Try again.";
      return `The server refused the request (${error.status}).`;
    case "network":
    case "timeout":
      return "Can't reach the server. Check your connection.";
    case "aborted":
      return "Cancelled.";
    case "parse":
    case "validation":
    case "too-large":
      return "The server sent something unexpected.";
    case "invalid":
      return "This request can't be sent.";
  }
}

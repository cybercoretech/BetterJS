/**
 * Write an API route without try/catch
 *
 * `@betterjs-dev/handler` is the server side of the previous recipe. You say
 * what the route accepts with schemas and what each of your errors means as
 * HTTP; your code only handles the happy path and returns a `Result`.
 *
 * A body that fails the schema never reaches your code: it gets a 400 that
 * lists every issue. An `err` you return gets the status from `errors`, and
 * TypeScript checks that mapping covers every error the route returns. If
 * something throws, the client gets a plain 500 and the details go only to
 * your log. Each handler is a web-standard `(request) => Response`, so it
 * plugs into Hono, Next.js, Bun, Deno or Workers.
 */
import { handle, reply } from "@betterjs-dev/handler";
import { err, ok } from "@betterjs-dev/result";
import { boolean, object, string } from "@betterjs-dev/validation";

const NewTodo = object({ title: string(), done: boolean().optional() });

export interface Todo {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoRoutesOptions {
  /** Where todos live; a database in a real app. */
  store?: Map<string, Todo>;
  /** How many todos the list holds. */
  limit?: number;
  /** Your logger: gets anything that crashed. */
  log?: (error: unknown) => void;
}

export function todoRoutes({ store = new Map(), limit = 100, log }: TodoRoutesOptions = {}) {
  const onError = (error: unknown) => log?.(error);

  // POST /todos
  const create = handle(
    {
      body: NewTodo,
      errors: (_error: "list-full") => ({
        status: 409,
        title: "The list is full",
        detail: `A list holds ${limit} todos.`,
      }),
      onError,
    },
    ({ body }) => {
      if (store.size >= limit) return err("list-full");
      const todo: Todo = {
        id: String(store.size + 1),
        title: body.title,
        done: body.done ?? false,
      };
      store.set(todo.id, todo);
      return ok(reply(201, todo, { location: `/todos/${todo.id}` }));
    },
  );

  // GET /todos/:id
  const read = handle(
    {
      params: object({ id: string() }),
      errors: (_error: "not-found") => ({ status: 404, title: "No such todo" }),
      onError,
    },
    ({ params }) => {
      const todo = store.get(params.id);
      return todo ? ok(todo) : err("not-found");
    },
  );

  return { create, read };
}

// In Hono, for example:
//   const { create, read } = todoRoutes();
//   app.post("/todos", (c) => create(c.req.raw));
//   app.get("/todos/:id", (c) => read(c.req.raw, { params: c.req.param() }));

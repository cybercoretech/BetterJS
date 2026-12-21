// BetterJS package data for the site and the asset build.
// Versions come from site/js/versions.js, which `pnpm docs:build` generates
// from each package.json. exports = public names in index.ts, tests = test
// cases, gz = minified + gzipped bytes (dist bundled with its @betterjs-dev
// deps, as bundlejs measures), deps = workspace deps. `pnpm docs:build` fails
// when exports or gz drift from the code.
// Examples are copied from each package README.

import { VERSION, VERSIONS } from "./versions.js";

// Newest release across the packages, for the social card.
export { VERSION };

export const PACKAGES = [
  {
    id: "result",
    version: VERSIONS.result,
    part: "BJS-RES-001",
    line: "result",
    exports: 17,
    tests: 23,
    gz: 367,
    deps: [],
    what: "ok / err instead of throw",
    blurb:
      "Explicit success and failure. A function returns a Result, and the type tells the caller it can fail.",
    example: `import { tryCatch, match } from "@betterjs-dev/result";

const parsed = tryCatch(() => JSON.parse(input));
// Result<unknown, unknown>

const message = match(parsed, {
  ok: (value) => \`parsed: \${JSON.stringify(value)}\`,
  err: (error) => \`invalid JSON: \${String(error)}\`,
});`,
  },
  {
    id: "validation",
    version: VERSIONS.validation,
    part: "BJS-VAL-002",
    line: "result",
    exports: 15,
    tests: 34,
    gz: 1215,
    deps: ["result"],
    what: "runtime shape checks",
    blurb:
      "Check unknown data at the edge of your app. safeParse hands back a Result, and every validator speaks Standard Schema, both ways.",
    example: `import { object, string, number, array, fromStandard } from "@betterjs-dev/validation";

const user = object({
  name: string(),
  age: number().optional(),
  tags: array(string()),
});

const result = user.safeParse(JSON.parse(raw));
if (result.ok) use(result.value);

// Standard Schema, both ways: works in tRPC or Hono, and wraps zod or valibot
const fromZod = fromStandard(z.object({ name: z.string() }));
const checked = await fromZod.safeParse(input); // Result<{ name: string }, ValidationError>`,
  },
  {
    id: "datetime",
    version: VERSIONS.datetime,
    part: "BJS-DTM-003",
    line: "result",
    exports: 13,
    tests: 18,
    gz: 779,
    deps: ["result"],
    what: "local-time date math",
    blurb:
      "Parsing, date math, formatting and durations on plain Date values. Parsing returns a Result.",
    example: `import { parseIso, addMonths, formatDate } from "@betterjs-dev/datetime";

const parsed = parseIso("2026-12-11");
if (parsed.ok) {
  const inAMonth = addMonths(parsed.value, 1);
  console.log(formatDate(inAMonth, "DD/MM/YYYY"));
}`,
  },
  {
    id: "types",
    version: VERSIONS.types,
    part: "BJS-TYP-004",
    line: "types",
    exports: 17,
    tests: 16,
    gz: 0,
    deps: [],
    what: "type-level utilities",
    blurb:
      "Reusable type helpers: brands, JSON values, non-empty arrays, exactly-one-of. Almost nothing at runtime.",
    example: `import type { Brand, JsonValue, NonEmptyArray } from "@betterjs-dev/types";

type UserId = Brand<string, "UserId">;
type Payload = JsonValue;
type Items = NonEmptyArray<string>;`,
  },
  {
    id: "immutable",
    version: VERSIONS.immutable,
    part: "BJS-IMM-005",
    line: "types",
    exports: 10,
    tests: 23,
    gz: 570,
    deps: ["types"],
    what: "structural-sharing updates",
    blurb: "Update deep data without mutating it. Unchanged branches are shared, not copied.",
    example: `import { setIn, updateIn, mergeDeep } from "@betterjs-dev/immutable";

const next = setIn(state, ["user", "name"], "Ada");
const merged = mergeDeep(config, { server: { port: 8080 } });`,
  },
  {
    id: "core",
    version: VERSIONS.core,
    part: "BJS-COR-006",
    line: "solo",
    exports: 5,
    tests: 11,
    gz: 274,
    deps: [],
    what: "error base · typed emitter",
    blurb:
      "Shared primitives: a BetterJsError base class with codes, and a small typed event emitter.",
    example: `import { BetterJsError, createEmitter } from "@betterjs-dev/core";

const changed = createEmitter<string>();
const off = changed.on((name) => console.log(\`\${name} changed\`));
changed.emit("config.json");
off();`,
  },
  {
    id: "utils",
    version: VERSIONS.utils,
    part: "BJS-UTL-007",
    line: "solo",
    exports: 11,
    tests: 24,
    gz: 584,
    deps: [],
    what: "asserts · guards · equality",
    blurb: "General helpers: invariant, clamp, once, typed entries and deep equality.",
    example: `import { invariant, clamp, deepEqual } from "@betterjs-dev/utils";

invariant(config, "config is required");
const progress = clamp(done / total, 0, 1);
deepEqual({ a: [1, 2] }, { a: [1, 2] }); // true`,
  },
  {
    id: "collections",
    version: VERSIONS.collections,
    part: "BJS-COL-008",
    line: "solo",
    exports: 14,
    tests: 27,
    gz: 719,
    deps: [],
    what: "group · partition · sort",
    blurb:
      "Array and record operations with good types: groupBy, partition, sortBy, uniqBy and more.",
    example: `import { groupBy, partition, sortBy } from "@betterjs-dev/collections";

const byTeam = groupBy(people, (p) => p.team);
const [admins, rest] = partition(people, (p) => p.admin);
const ordered = sortBy(people, (p) => p.name);`,
  },
  {
    id: "async",
    version: VERSIONS.async,
    part: "BJS-ASY-009",
    line: "result",
    exports: 16,
    tests: 43,
    gz: 1171,
    deps: ["result"],
    what: "retry · timeout · limits",
    blurb:
      "Bounded async work: retries, timeouts, concurrency limits and abortable sleeps. The safe* versions return a Result instead of throwing.",
    example: `import { mapLimit, retry, safeWithTimeout, TimeoutError } from "@betterjs-dev/async";

// At most 8 downloads at once
const pages = await mapLimit(urls, 8, (url) => fetch(url).then((r) => r.text()));
const response = await retry(() => fetch(url), { attempts: 5, delay: 200 });

// safe* never throws: a timeout comes back on the err track
const page = await safeWithTimeout(fetch(url), 5000);
if (!page.ok && page.error instanceof TimeoutError) console.log("too slow");`,
  },
  {
    id: "http",
    version: VERSIONS.http,
    part: "BJS-HTP-010",
    line: "result",
    exports: 17,
    tests: 68,
    gz: 2865,
    deps: ["result"],
    what: "fetch · retry · schema",
    blurb:
      "Call an API without try/catch: timeouts that abort, retries only where they are safe, and a schema-checked body. Every failure is a typed error you can switch on.",
    example: `import { createClient, formatError } from "@betterjs-dev/http";

const api = createClient({ baseUrl: "https://example.com/api/", timeout: 5000 });

// Result<{ id: number; name: string }, HttpError>
const user = await api.get(\`users/\${id}\`, { schema: User });

if (!user.ok) {
  if (user.error.kind === "status" && user.error.status === 404) show("No such user");
  else console.error(formatError(user.error));
}`,
  },
  {
    id: "handler",
    version: VERSIONS.handler,
    part: "BJS-HDL-011",
    line: "result",
    exports: 11,
    tests: 31,
    gz: 1308,
    deps: ["result"],
    what: "request · schema · response",
    blurb:
      "Write a route handler without try/catch: params, query and body checked by your schemas, a Result turned into a Response, and RFC 9457 problem details for every error.",
    example: `import { handle, reply } from "@betterjs-dev/handler";

export const POST = handle(
  {
    body: NewTodo,
    errors: (error: "list-full") => ({ status: 409, title: "The list is full" }),
  },
  async ({ body }) => {
    if (await isFull()) return err("list-full");
    return ok(reply(201, await save(body)));
  },
);`,
  },
];

// Lines of the map. Interchanges are real workspace dependencies.
export const LINES = [
  {
    id: "result",
    name: "Result line",
    color: "acid",
    stops: ["result", "validation", "datetime", "async", "http", "handler"],
  },
  { id: "types", name: "Types line", color: "cyan", stops: ["types", "immutable"] },
  {
    id: "solo",
    name: "Standalone",
    color: "orange",
    stops: ["core", "utils", "collections"],
  },
];

// Every package in one minified + gzipped bundle (shared deps counted once).
export const GZ_ALL = 8249;

export const STATS = {
  packages: PACKAGES.length,
  exports: PACKAGES.reduce((n, p) => n + p.exports, 0),
  tests: PACKAGES.reduce((n, p) => n + p.tests, 0),
  gzipKB: (GZ_ALL / 1024).toFixed(1),
  thirdPartyDeps: 0,
  version: VERSION,
};

// One 24×24 stroke drawing per package. Elements with class "f" are filled.
export const GLYPH = {
  result: `<path d="M2.5 12h6l4-5h9M8.5 12l4 5h9"/><circle cx="2.5" cy="12" r="1.6" class="f"/>`,
  async: `<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l3.5 2.2"/><path d="M20.5 4v4.2h-4.2"/>`,
  validation: `<path d="M3.5 4.5h17l-6.5 7.5v6l-4 2.2V12z"/>`,
  types: `<path d="M7.5 6.5 2.5 12l5 5.5M16.5 6.5l5 5.5-5 5.5M9.5 8.5h5M12 8.5v8"/>`,
  collections: `<rect x="3.5" y="3.5" width="7" height="7"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="3.5" y="13.5" width="7" height="7"/><rect x="13.5" y="13.5" width="7" height="7" class="f"/>`,
  datetime: `<rect x="3.5" y="5" width="17" height="15.5"/><path d="M3.5 9.5h17M8 2.8v4.4M16 2.8v4.4"/><rect x="13" y="13" width="3.5" height="3.5" class="f"/>`,
  immutable: `<path d="M12 2.8l8 4.6v9.2L12 21.2l-8-4.6V7.4z"/><path d="M12 2.8V12m0 0 8-4.6M12 12l-8-4.6M12 12v9.2"/>`,
  utils: `<circle cx="12" cy="12" r="8.8"/><path d="M7.8 10h8.4M7.8 14h8.4"/>`,
  http: `<path d="M2.5 12h19M12 2.5c3 3 4 6 4 9.5s-1 6.5-4 9.5c-3-3-4-6-4-9.5s1-6.5 4-9.5z"/><circle cx="12" cy="12" r="9.5"/>`,
  handler: `<rect x="7.5" y="5.5" width="9" height="13"/><path d="M1.5 12h6M16.5 12h6M19.5 9l3 3-3 3"/>`,
  core: `<circle cx="12" cy="12" r="2.4" class="f"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-30 12 12)"/>`,
};

export function glyph(id, { size = 24, stroke = 1.6 } = {}) {
  const body = GLYPH[id].replaceAll('class="f"', 'fill="currentColor"');
  return `<svg class="glyph" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${body}</svg>`;
}

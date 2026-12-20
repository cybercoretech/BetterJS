// The comparison page: BetterJS next to the libraries people usually pick.
// The BetterJS side of each comparison is a tested file in
// examples/recipes/src/compare/. The other side is written from that
// library's own docs and is NOT run by our CI; every claim about another
// library links to the page it came from.

import { PACKAGES } from "../../../site/js/packages.js";
import { highlight } from "../../../site/js/highlight.js";
import { API_BASE } from "./model.js";
import { BODY_END, bodyStart, escText, external, head } from "./pages.js";

export const COMPARE_PATH = "/docs/compare/";
export const CHECKED_ON = "2026-12-19";

const REPO = "https://github.com/cybercoretech/BetterJS";
const ISSUES = `${REPO}/issues`;
const SRC = `${REPO}/blob/main/examples/recipes/src/compare`;

const NEVERTHROW = "https://github.com/supermacro/neverthrow#readme";
const P_RETRY = "https://github.com/sindresorhus/p-retry#options";
const P_LIMIT = "https://github.com/sindresorhus/p-limit#readme";
const ZOD_STANDARD =
  "https://github.com/colinhacks/zod/blob/main/packages/zod/src/v4/core/schemas.ts";
const ZOD_SIZE = "https://github.com/colinhacks/zod/blob/main/packages/docs/content/compile.mdx";
const VALIBOT_SIZE = "https://valibot.dev/guides/comparison/";
const VALIBOT_STANDARD = "https://valibot.dev/guides/integrate-valibot/";
const REMEDA = "https://github.com/remeda/remeda#readme";
const DATE_FNS_TOKENS =
  "https://github.com/date-fns/date-fns/blob/main/pkgs/core/docs/unicodeTokens.md";
const DATE_FNS_PARSE =
  "https://github.com/date-fns/date-fns/blob/main/pkgs/core/src/parseISO/index.ts";
const DATE_FNS_FORMAT =
  "https://github.com/date-fns/date-fns/blob/main/pkgs/core/src/format/index.ts";
const DATE_FNS_I18N = "https://github.com/date-fns/date-fns/blob/main/pkgs/core/docs/i18n.md";
const DATE_FNS_TZ = "https://github.com/date-fns/tz#readme";
const DATE_FNS_ADD_MONTHS =
  "https://github.com/date-fns/date-fns/blob/main/pkgs/core/src/addMonths/index.ts";
const IMMER_PRODUCE = "https://immerjs.github.io/immer/produce";
const IMMER_API = "https://immerjs.github.io/immer/api";

/**
 * One entry per BetterJS package that has a well-known alternative.
 * `facts` are claims about the other library, each with its source.
 */
export const COMPARISONS = [
  {
    id: "result",
    pkg: "result",
    task: "Parse a port number, then describe it",
    them: [
      {
        name: "neverthrow",
        url: NEVERTHROW,
        file: "neverthrow.ts",
        code: `import { err, ok, type Result } from "neverthrow";

export function parsePort(text: string): Result<number, string> {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? ok(n) : err(\`not a port: \${text}\`);
}

export const nextPort = (text: string) =>
  parsePort(text)
    .map((port) => port + 1)
    .match(
      (next) => \`next port is \${next}\`,
      (message) => message,
    );
`,
      },
    ],
    facts: [
      {
        text: "Results are classes: you chain `.map`, `.andThen` and `.match` on the value itself.",
        src: NEVERTHROW,
      },
      {
        text: "`ResultAsync` wraps a promise of a Result, so async steps chain the same way.",
        src: NEVERTHROW,
      },
      {
        text: "`combine` stops at the first error; `combineWithAllErrors` collects every error.",
        src: NEVERTHROW,
      },
    ],
    pickUs: [
      "Results are plain `{ ok, value }` objects: they survive `JSON.stringify`, `postMessage` and `structuredClone` as they are.",
      "You want the same Result type across validation, dates and async helpers.",
    ],
    pickThem: [
      "You prefer method chaining to nested function calls.",
      "You chain many async steps: `ResultAsync` reads better than awaiting each `Promise<Result>`.",
      "You need to collect every error from a list (BetterJS `all` returns the first).",
    ],
  },
  {
    id: "validation",
    pkg: "validation",
    task: "Check a user object and list every problem",
    them: [
      {
        name: "zod",
        url: "https://zod.dev",
        file: "zod.ts",
        code: `import * as z from "zod";

const User = z.object({ name: z.string(), age: z.number().min(0) });

export function checkUser(input: unknown) {
  const result = User.safeParse(input);
  return result.success ? \`hello \${result.data.name}\` : result.error.issues.map((i) => i.message);
}
`,
      },
      {
        name: "valibot",
        url: "https://valibot.dev",
        file: "valibot.ts",
        code: `import * as v from "valibot";

const User = v.object({ name: v.string(), age: v.pipe(v.number(), v.minValue(0)) });

export function checkUser(input: unknown) {
  const result = v.safeParse(User, input);
  return result.success ? \`hello \${result.output.name}\` : result.issues.map((i) => i.message);
}
`,
      },
    ],
    facts: [
      {
        text: "Every Zod 4 schema implements Standard Schema (vendor `zod`, version 1).",
        src: ZOD_STANDARD,
      },
      {
        text: "Zod's own figures for a four-key object schema: 24.1 KB with `zod`, 4.6 KB with Zod Mini.",
        src: ZOD_SIZE,
      },
      {
        text: "Valibot's own figure for a login form schema: 1.4 kB, thanks to tree shaking.",
        src: VALIBOT_SIZE,
      },
      {
        text: "Valibot schemas work through the Standard Schema interface too.",
        src: VALIBOT_STANDARD,
      },
    ],
    pickUs: [
      "You want validation that returns the same `Result` as the rest of your code.",
      "A small, fixed set of validators is enough: strings, numbers, booleans, literals, arrays, objects, unions, plus `refine` and `transform`.",
    ],
    pickThem: [
      "You need built-in formats (email, URL, UUID, dates), error-message i18n or JSON Schema output.",
      "You want a large ecosystem of form and router integrations built around that library.",
      "Both implement Standard Schema, so you can mix them: `fromStandard` runs a zod or valibot schema and returns a Result (recipe 05).",
    ],
  },
  {
    id: "async",
    pkg: "async",
    task: "Retry a flaky call, and fetch many URLs 5 at a time",
    them: [
      {
        name: "p-retry + p-limit",
        url: P_RETRY,
        file: "p-retry-p-limit.ts",
        code: `import pRetry from "p-retry";
import pLimit from "p-limit";

// \`retries\` counts the retries after the first try: 2 retries = 3 attempts.
// Waits 200 ms, then 400 ms. Rejects after the last failure.
export const getWithRetry = (load: () => Promise<string>) =>
  pRetry(load, { retries: 2, minTimeout: 200 });

const limit = pLimit(5);

// Like Promise.all with at most 5 running: rejects on the first failure.
export const loadAll = (urls: readonly string[], load: (url: string) => Promise<string>) =>
  limit.map(urls, load);
`,
      },
    ],
    facts: [
      {
        text: "p-retry defaults: 10 retries, 1000 ms before the first retry, factor 2.",
        src: P_RETRY,
      },
      {
        text: "p-retry has random jitter (`randomize`), a total time budget (`maxRetryTime`) and an `onFailedAttempt` hook.",
        src: P_RETRY,
      },
      {
        text: "p-retry's options have no per-attempt timeout; a hung attempt is not interrupted.",
        src: P_RETRY,
      },
      {
        text: "p-limit exposes `activeCount`, `pendingCount` and `clearQueue`, and `limit.map` behaves like `Promise.all`.",
        src: P_LIMIT,
      },
    ],
    pickUs: [
      "You want a per-attempt deadline: `withTimeout` inside `retry` (recipe 03).",
      "You want failures as values: `safeRetry`, `safeMapLimit` and `safeWithTimeout` return a Result and never reject.",
      "Defaults sized for UI and API calls: 3 attempts, 100 ms first delay, 5 s cap.",
    ],
    pickThem: [
      "You need jitter or a total retry-time budget.",
      "You need to inspect or clear the queue of a long-lived limiter.",
    ],
  },
  {
    id: "collections",
    pkg: "collections",
    task: "Total each customer's orders, biggest first",
    them: [
      {
        name: "remeda",
        url: REMEDA,
        file: "remeda.ts",
        code: `import * as R from "remeda";

export const totals = (orders: readonly { customer: string; total: number }[]) =>
  R.pipe(
    orders,
    R.groupBy((o) => o.customer),
    R.mapValues((list) => R.sum(list.map((o) => o.total))),
    R.entries(),
    R.sortBy([([, total]) => total, "desc"]),
  );
`,
      },
    ],
    facts: [
      {
        text: "Every function works data-first, `fn(data, …)`, or data-last inside `pipe`.",
        src: REMEDA,
      },
      {
        text: "`pipe` evaluates lazily where it can: `take(3)` stops after three items.",
        src: REMEDA,
      },
      {
        text: '`sortBy` takes several criteria, each optionally `"desc"`.',
        src: REMEDA,
      },
    ],
    pickUs: [
      "You want a dozen array helpers with one plain call style, and nothing to learn about pipes.",
    ],
    pickThem: [
      "You want object, string and number helpers as well, in one library.",
      "You like pipelines, or need lazy evaluation over large arrays.",
      "You sort by several keys (BetterJS `sortBy` takes one).",
    ],
  },
  {
    id: "datetime",
    pkg: "datetime",
    task: "Format a date and count the days until it",
    them: [
      {
        name: "date-fns",
        url: "https://date-fns.org",
        file: "date-fns.ts",
        code: `import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

export function countdown(iso: string, today: Date) {
  const date = parseISO(iso);
  if (!isValid(date)) return undefined; // parseISO returns an Invalid Date, it doesn't throw
  // Unicode tokens: dd/MM/yyyy. "DD" and "YYYY" mean day-of-year and week-year.
  return \`\${format(date, "dd/MM/yyyy")} is in \${differenceInCalendarDays(date, today)} days\`;
}
`,
      },
    ],
    facts: [
      {
        text: "`parseISO` returns an Invalid Date for input it can't read, instead of throwing.",
        src: DATE_FNS_PARSE,
      },
      {
        text: '`format` throws `RangeError("Invalid time value")` when given an Invalid Date.',
        src: DATE_FNS_FORMAT,
      },
      {
        text: "Format tokens are Unicode: `yyyy` and `dd`. `YYYY` and `DD` are rejected unless you opt in.",
        src: DATE_FNS_TOKENS,
      },
      { text: "Locales for formatting are built in.", src: DATE_FNS_I18N },
      { text: "Time zones come from the separate `@date-fns/tz` package.", src: DATE_FNS_TZ },
      {
        text: "`addMonths` clamps to the end of the month, like BetterJS: Jan 30 + 1 month is Feb 28.",
        src: DATE_FNS_ADD_MONTHS,
      },
    ],
    pickUs: [
      "Local dates are all you handle, and you want a bad date string to be an `err`, not an Invalid Date that turns up later.",
      "Thirteen functions are enough: parse, format, add, compare, durations.",
    ],
    pickThem: [
      "You need locales, time zones, or parsing with custom format strings.",
      "You need calendar helpers BetterJS doesn't have: weeks, quarters, business days.",
      "Watch the tokens: BetterJS uses `YYYY-MM-DD`; date-fns uses `yyyy-MM-dd`. Patterns don't copy across.",
    ],
  },
  {
    id: "immutable",
    pkg: "immutable",
    task: "Change one nested value without touching the original",
    them: [
      {
        name: "immer",
        url: IMMER_PRODUCE,
        file: "immer.ts",
        code: `import { produce } from "immer";
import type { State } from "./betterjs-immutable"; // the same State interface

// You edit a draft; immer builds the new state from your edits.
export const setTheme = (state: State, theme: "dark" | "light") =>
  produce(state, (draft) => {
    draft.user.settings.theme = theme;
  });
`,
      },
    ],
    facts: [
      {
        text: "`produce` lets you edit a draft with plain assignments; unchanged branches are shared.",
        src: IMMER_PRODUCE,
      },
      {
        text: "Results are frozen automatically (`setAutoFreeze`, on by default).",
        src: IMMER_API,
      },
      { text: "It can record changes as patches (`produceWithPatches`).", src: IMMER_API },
    ],
    pickUs: [
      "Updates are small and few: `setIn`, `updateIn`, `pick`, `omit`, array `push` and `updateAt`, with no drafts or proxies to learn.",
    ],
    pickThem: [
      "Your updates touch several fields at once: a draft with assignments reads better.",
      "You want typed paths: immer's draft is fully typed, while a typo in a BetterJS path still compiles.",
      "You need patches for undo or syncing.",
    ],
  },
];

const PKG = Object.fromEntries(PACKAGES.map((p) => [p.id, p]));

/** Escapes text and turns `backticks` into <code>. */
export const inline = (s) => escText(s).replace(/`([^`]+)`/g, "<code>$1</code>");

export function codeCard(file, code, note) {
  return `<figure class="code-card cmp-code"><figcaption><span>${escText(file)}</span><span class="cmp-note">${note}</span></figcaption><pre><code>${highlight(code.trimEnd(), "ts")}</code></pre></figure>`;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

function section(c, ours, n) {
  const meta = PKG[c.pkg] ?? {};
  const theirs = c.them.map((t) => codeCard(t.file, t.code, "from their docs · not run by our CI"));
  const names = c.them.map((t) => t.name).join(" / ");
  return `<section class="cmp" id="${c.id}" aria-labelledby="h-${c.id}">
        <p class="kick">// ${String(n).padStart(2, "0")} · <a href="${API_BASE}${c.pkg}/">${c.pkg}</a> vs ${c.them.map((t) => external(t.url, escText(t.name))).join(" ")}</p>
        <h2 class="cmp-h" id="h-${c.id}">${escText(c.task)}</h2>
        <div class="cmp-pair">
          ${codeCard(`betterjs-${c.id}.ts`, ours, `tested in CI · ${external(`${SRC}/${c.id}.ts`, "source")}`)}
          ${theirs.join("\n          ")}
        </div>
        <div class="cmp-pick">
          <div><h3>Pick BetterJS ${c.pkg} if</h3><ul>${c.pickUs.map((p) => `<li>${inline(p)}</li>`).join("")}</ul><p class="cmp-size">${meta.gz ? `whole package: ${kb(meta.gz)} gzipped` : ""}</p></div>
          <div><h3>Pick ${escText(names)} if</h3><ul>${c.pickThem.map((p) => `<li>${inline(p)}</li>`).join("")}</ul></div>
        </div>
        <details class="cmp-facts">
          <summary>What their docs say <span>${c.facts.length} sources</span></summary>
          <ul>${c.facts.map((f) => `<li>${inline(f.text)} ${external(f.src, "source")}</li>`).join("")}</ul>
        </details>
      </section>`;
}

/** The comparison page. `ours` maps each comparison id to its tested file. */
export function renderComparePage(ours) {
  for (const c of COMPARISONS) {
    if (typeof ours[c.id] !== "string")
      throw new Error(
        `no tested file for the ${c.id} comparison (examples/recipes/src/compare/${c.id}.ts)`,
      );
  }
  const rows = COMPARISONS.map((c) => {
    const meta = PKG[c.pkg] ?? {};
    return `<tr><th scope="row"><a href="#${c.id}">${escText(meta.what ?? c.task)}</a></th><td><a href="${API_BASE}${c.pkg}/">${c.pkg}</a>${meta.gz ? ` <small>${kb(meta.gz)}</small>` : ""}</td><td>${c.them.map((t) => escText(t.name)).join(", ")}</td></tr>`;
  }).join("\n            ");

  return (
    head({
      title: "BetterJS compared · neverthrow, zod, valibot, p-retry, remeda, date-fns, immer",
      description:
        "When to use BetterJS, and when to pick neverthrow, zod, valibot, p-retry, p-limit, remeda, date-fns or immer instead. Every claim links to that library's docs.",
      path: COMPARE_PATH,
      image: "/assets/cards/social.png",
      imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
    }) +
    bodyStart(COMPARE_PATH) +
    `
    <main id="main" class="section cmp-page">
      <p class="kick">// compare</p>
      <h1 class="api-h">When to use BetterJS. And when not to.</h1>
      <p class="sub">BetterJS is small packages that share one <code>Result</code> type. The libraries below go deeper in their own area, and often that's what you need. Each section does the same task both ways and says plainly when to pick the other one.</p>
      <p class="cmp-honest">The BetterJS code is tested in CI. The other code follows each library's own docs and is not run by our CI. Sizes are each project's own figures, measured in different ways, so compare them loosely. Checked against their docs on ${CHECKED_ON}; if something has changed, ${external(ISSUES, "open an issue")}.</p>
      <p class="rcp-migrate">Switching? Step-by-step guides: <a href="/docs/migrate/try-catch/">from try/catch</a> and <a href="/docs/migrate/zod/">from zod</a>.</p>
      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead><tr><th scope="col">You need</th><th scope="col">BetterJS</th><th scope="col">Often picked instead</th></tr></thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
      ${COMPARISONS.map((c, i) => section(c, ours[c.id], i + 1)).join("\n      ")}
    </main>
` +
    BODY_END
  );
}

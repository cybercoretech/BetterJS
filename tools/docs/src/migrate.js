// The migration guides (/docs/migrate/): from try/catch, and from zod.
// The BetterJS code of every step is a tested file in
// examples/recipes/src/migrate/<guide>/. The try/catch "before" files are
// tested too (they must behave like the "after" files); zod's code follows
// zod's docs and is not run by our CI, and every claim about zod links to them.

import { API_BASE } from "./model.js";
import { BODY_END, bodyStart, escText, external, head } from "./pages.js";
import { CHECKED_ON, codeCard, inline } from "./compare.js";

export const MIGRATE_BASE = "/docs/migrate/";

const REPO = "https://github.com/cybercoretech/BetterJS";
const SRC = `${REPO}/blob/main/examples/recipes/src/migrate`;
const ZOD_BASICS = "https://zod.dev/basics";
const ZOD_API = "https://zod.dev/api";
const ZOD_ERRORS = "https://zod.dev/error-customization";
const ZOD_STANDARD = "https://standardschema.dev";

export const GUIDES = [
  {
    slug: "try-catch",
    title: "From try/catch to Result",
    lede: "Turn functions that throw into functions that return a `Result`, one at a time. Each step shows the same code both ways, and both versions are tested to give the same answers.",
    steps: [
      {
        id: "function",
        title: "A function that throws",
        text: [
          "Start with one function. Instead of throwing, return `ok(value)` or `err(reason)`: the return type now says it can fail, and with what.",
          "`tryCatch` wraps code that may throw (here `JSON.parse`), and `andThen` runs the next check only on the ok track.",
        ],
        beforeFile: "try-catch/1-throwing-function.before.ts",
        after: "try-catch/1-throwing-function.after.ts",
      },
      {
        id: "callers",
        title: "Its callers",
        text: [
          "Callers stop guessing. With try/catch the caught value is `unknown`; with `match` both cases are required, and the error is the type the function promised.",
        ],
        beforeFile: "try-catch/2-callers.before.ts",
        after: "try-catch/2-callers.after.ts",
      },
      {
        id: "async",
        title: "Async code: retries and timeouts",
        text: [
          "A hand-written retry loop with a timeout needs a counter, a timer, a `finally` and a re-throw. `safeRetry` and `withTimeout` do the same in one line and hand back a `Result` instead of rejecting.",
        ],
        beforeFile: "try-catch/3-async.before.ts",
        after: "try-catch/3-async.after.ts",
      },
      {
        id: "many",
        title: "Many items",
        text: [
          "When each item can fail, keep the good ones and collect every problem, without one bad item ending the loop. Or use `all` to get every value, or the first problem.",
        ],
        beforeFile: "try-catch/4-many-items.before.ts",
        after: "try-catch/4-many-items.after.ts",
      },
    ],
    keep: {
      title: "Where throw still belongs",
      items: [
        "Bugs, not outcomes: a broken invariant should crash loudly. Use `invariant` or `assertNever` from utils.",
        "At the edge of your program, where a framework expects a throw or a rejected promise: `unwrap` or `expect` there, once.",
        "Code you don't own still throws. Wrap it with `tryCatch` or `fromPromise` where it enters your code.",
        "You don't have to convert everything at once: a function that returns a `Result` and one that throws can call each other.",
      ],
    },
  },
  {
    slug: "zod",
    title: "From zod to BetterJS validation",
    lede: "Most zod schemas translate line by line, and the inferred types match. BetterJS is smaller and has fewer built-in checks, so this guide also says plainly when to stay with zod, or keep your zod schemas and switch the code around them first.",
    mapping: [
      ["`z.string()`, `z.number()`, `z.boolean()`", "`string()`, `number()`, `boolean()`", ""],
      ['`z.literal("a")`, `z.array(s)`', '`literal("a")`, `array(s)`', ""],
      ["`z.object({ … })`, `z.union([a, b])`", "`object({ … })`, `union([a, b])`", ""],
      ["`.optional()`, `.nullable()`", "`.optional()`, `.nullable()`", ""],
      [
        "`.refine(fn, …)`, `.transform(fn)`",
        "`.refine(fn, message)`, `.transform(fn)`",
        "refine takes a message string",
      ],
      ["`z.infer<typeof S>`", "`Infer<typeof S>`", ""],
      ["`S.parse(x)` throws `ZodError`", "`S.parse(x)` throws `ValidationError`", ""],
      [
        "`S.safeParse(x)`: `success`, `data`, `error`",
        "`S.safeParse(x)`: `ok`, `value`, `error`",
        "a BetterJS `Result`",
      ],
      [
        "`error.issues`: `code`, `path`, `message`",
        "`error.issues`: `path`, `message`",
        "no issue codes",
      ],
      ['`z.enum(["a", "b"])`', '`union([literal("a"), literal("b")])`', ""],
      ["`z.email()`, `.min(n)`, `.max(n)`", "`.refine(…)`", "no built-in formats"],
      ["`z.coerce.number()`", "`unknown().transform(Number)`", ""],
      [
        "`z.record`, `z.tuple`, `z.date`, …",
        "not built in",
        "use `unknown().refine(…)`, or stay with zod",
      ],
    ],
    steps: [
      {
        id: "schema",
        title: "Schemas",
        text: [
          "Swap `z.` for plain imports. The object, optional and nullable fields infer the same type.",
        ],
        beforeCode: `import * as z from "zod";

export const User = z.object({
  name: z.string(),
  age: z.number().optional(),
  tags: z.array(z.string()),
  nickname: z.string().nullable(),
});

export type UserT = z.infer<typeof User>;`,
        after: "zod/1-schema.ts",
      },
      {
        id: "parse",
        title: "parse and safeParse",
        text: [
          "`safeParse` returns a `Result`: check `ok` instead of `success`, read `value` instead of `data`. Because it's the same `Result` as every other BetterJS package, it chains with `map`, `andThen` and `match`.",
        ],
        beforeCode: `import { User } from "./schema";

export function signUp(input: unknown): string {
  const result = User.safeParse(input);
  if (!result.success) return \`could not sign up: \${result.error.issues.length} problems\`;
  return \`welcome, \${result.data.name}\`;
}`,
        after: "zod/2-parse.ts",
      },
      {
        id: "errors",
        title: "Errors",
        text: [
          "Issues have the same `path` and `message`, and every problem is reported, not only the first. There are no issue codes, and messages are English only.",
        ],
        beforeCode: `import { User } from "./schema";

export function fieldErrors(input: unknown): Record<string, string> {
  const result = User.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
  );
}`,
        after: "zod/3-errors.ts",
      },
      {
        id: "missing",
        title: "Pieces zod has built in",
        text: [
          "zod ships string formats, length checks, enums and coercion. In BetterJS you write them with `refine`, `union` and `transform`. That's a few lines each, but they're yours to write and test.",
        ],
        beforeCode: `import * as z from "zod";

export const Email = z.email();
export const Username = z.string().min(3);
export const Plan = z.enum(["free", "pro"]);
export const Port = z.coerce.number().int();`,
        after: "zod/4-missing-pieces.ts",
      },
      {
        id: "gradual",
        title: "Keep your zod schemas while you switch",
        text: [
          "You don't have to rewrite every schema first. zod 4 implements Standard Schema, and `fromStandard` turns any Standard Schema into a BetterJS validator that returns a `Result`. Switch the code around a schema now; rewrite the schema later, or never.",
          "It works the other way too: BetterJS schemas are Standard Schemas, so libraries that accept Standard Schema (standardschema.dev lists them) take them as they are.",
        ],
        beforeCode: `import { Order } from "./schemas"; // a zod schema

export const checkOrder = (input: unknown) => Order.safeParse(input);`,
        after: "zod/5-gradual.ts",
      },
    ],
    stay: [
      "Your schemas lean on many built-in formats and checks (emails, URLs, UUIDs, lengths, ranges): writing them all with `refine` is work zod has already done.",
      "You validate with async checks, like a database lookup: zod supports async refinements through `parseAsync`.",
      "You need custom or translated error messages: zod has an `error` option per schema and per parse, and built-in locales.",
      "A library you use needs zod itself, not just a Standard Schema.",
      "You have many large schemas and they work: wrap them with `fromStandard` (step 5) instead of rewriting.",
    ],
    facts: [
      {
        text: "`safeParse` returns an object with `success`, and either `data` or `error` (a `ZodError`).",
        src: ZOD_BASICS,
      },
      {
        text: "`parse` throws a `ZodError` whose `issues` each have `code`, `path` and `message`.",
        src: ZOD_BASICS,
      },
      { text: "String formats such as `z.email()` are built in.", src: `${ZOD_API}#emails` },
      { text: "`z.enum` takes a list of allowed strings.", src: `${ZOD_API}#enums` },
      {
        text: "`z.coerce.number()` converts the input before checking it.",
        src: `${ZOD_API}#coercion`,
      },
      {
        text: "Refinements can be async; then you must parse with `parseAsync`.",
        src: `${ZOD_API}#refinements`,
      },
      {
        text: "Error messages can be customized per schema and per parse, and zod ships locales.",
        src: ZOD_ERRORS,
      },
      { text: "zod implements the Standard Schema interface.", src: ZOD_STANDARD },
    ],
  },
];

function stepSection(guide, step, files, n) {
  const ours = files[step.after];
  if (typeof ours !== "string")
    throw new Error(
      `no tested file for step ${step.id} of the ${guide.slug} guide (examples/recipes/src/migrate/${step.after})`,
    );
  let before;
  if (step.beforeFile) {
    const code = files[step.beforeFile];
    if (typeof code !== "string")
      throw new Error(`missing examples/recipes/src/migrate/${step.beforeFile}`);
    before = codeCard(
      step.beforeFile.split("/").pop(),
      code,
      `tested: same results as the Result version · ${external(`${SRC}/${step.beforeFile}`, "source")}`,
    );
  } else {
    before = codeCard("with-zod.ts", step.beforeCode, "from zod's docs · not run by our CI");
  }
  const after = codeCard(
    step.after.split("/").pop(),
    ours,
    `tested in CI · ${external(`${SRC}/${step.after}`, "source")}`,
  );
  return `<section class="cmp" id="${step.id}" aria-labelledby="h-${step.id}">
        <p class="kick">// ${String(n).padStart(2, "0")} · step</p>
        <h2 class="cmp-h" id="h-${step.id}">${escText(step.title)}</h2>
        ${step.text.map((t) => `<p class="mig-text">${inline(t)}</p>`).join("\n        ")}
        <div class="cmp-pair">
          ${before}
          ${after}
        </div>
      </section>`;
}

function mappingTable(rows) {
  return `<div class="cmp-table-wrap">
        <table class="cmp-table mig-map">
          <thead><tr><th scope="col">zod</th><th scope="col">BetterJS</th><th scope="col">Note</th></tr></thead>
          <tbody>
            ${rows.map(([a, b, note]) => `<tr><td>${inline(a)}</td><td>${inline(b)}</td><td>${inline(note)}</td></tr>`).join("\n            ")}
          </tbody>
        </table>
      </div>`;
}

const PAGE_IMAGE = {
  image: "/assets/cards/social.png",
  imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
};

/** One guide. `files` maps paths under examples/recipes/src/migrate/ to their code. */
export function renderGuidePage(guide, files) {
  const steps = guide.steps.map((s, i) => stepSection(guide, s, files, i + 1));
  const toc = guide.steps
    .map((s) => `<li><a href="#${s.id}">${escText(s.title)}</a></li>`)
    .join("");
  const end = guide.keep
    ? `<section class="cmp mig-end" aria-labelledby="h-keep">
        <h2 class="cmp-h" id="h-keep">${escText(guide.keep.title)}</h2>
        <ul>${guide.keep.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>
      </section>`
    : `<section class="cmp mig-end" aria-labelledby="h-stay">
        <h2 class="cmp-h" id="h-stay">Stay with zod if</h2>
        <ul>${guide.stay.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>
        <details class="cmp-facts">
          <summary>What zod's docs say <span>${guide.facts.length} sources</span></summary>
          <ul>${guide.facts.map((f) => `<li>${inline(f.text)} ${external(f.src, "source")}</li>`).join("")}</ul>
        </details>
        <p class="cmp-honest">Checked against zod's docs on ${CHECKED_ON}. See also the ${`<a href="/docs/compare/#validation">comparison with zod and valibot</a>`}.</p>
      </section>`;

  return (
    head({
      title: `${guide.title} · BetterJS`,
      description: guide.lede.replace(/`/g, ""),
      path: `${MIGRATE_BASE}${guide.slug}/`,
      ...PAGE_IMAGE,
    }) +
    bodyStart(MIGRATE_BASE) +
    `
    <main id="main" class="section cmp-page mig-page">
      <p class="kick">// <a href="${MIGRATE_BASE}">migrate</a> · ${escText(guide.slug)}</p>
      <h1 class="api-h">${escText(guide.title)}</h1>
      <p class="sub">${inline(guide.lede)}</p>
      <nav class="mig-toc" aria-label="Steps"><ol>${toc}</ol></nav>
      ${guide.mapping ? mappingTable(guide.mapping) : ""}
      ${steps.join("\n      ")}
      ${end}
      <p class="mig-next">Next: the <a href="/docs/recipes/">recipes</a>, the <a href="${API_BASE}">API reference</a>, or <a href="/play/">try it in the playground</a>.</p>
    </main>
` +
    BODY_END
  );
}

/** The guides index. */
export function renderMigrateIndex() {
  const cards = GUIDES.map(
    (g) =>
      `<li><a href="${MIGRATE_BASE}${g.slug}/"><b>${escText(g.title)}</b><span>${inline(g.lede)}</span></a></li>`,
  ).join("\n        ");
  return (
    head({
      title: "Migration guides · BetterJS",
      description:
        "Move to BetterJS step by step: from try/catch to Result, and from zod to BetterJS validation. Every step is tested.",
      path: MIGRATE_BASE,
      ...PAGE_IMAGE,
    }) +
    bodyStart(MIGRATE_BASE) +
    `
    <main id="main" class="section cmp-page mig-page">
      <p class="kick">// migrate</p>
      <h1 class="api-h">Switch one step at a time.</h1>
      <p class="sub">Each guide shows the same code before and after, and the BetterJS side is tested in CI. You can stop at any step: old and new code work side by side.</p>
      <ul class="mig-cards">
        ${cards}
      </ul>
    </main>
` +
    BODY_END
  );
}

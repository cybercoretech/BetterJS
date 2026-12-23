// The launch post (/blog/safe-path/). Every code example is a tested file in
// examples/recipes/src/ (blog/ and compare/), and the numbers come from the
// site data, which `api:check` keeps in step with the code.

import { highlight } from "../../../site/js/highlight.js";
import { BODY_END, bodyStart, escText, external, head } from "./pages.js";
import { inline } from "./compare.js";

export const POST_PATH = "/blog/safe-path/";

export const POST = {
  title: "The safe path is the default path",
  date: "2026-12-21",
};

const WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];
const word = (n) => WORDS[n] ?? String(n);
const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** The opening line, with the package count in words. */
const lede = (packages) =>
  `BetterJS is ${word(packages)} small TypeScript packages built around one idea: a function that can fail should say so in its type. This is why, and what it looks like in real code.`;

const REPO = "https://github.com/cybercoretech/BetterJS";
const SRC = `${REPO}/blob/main/examples/recipes/src`;
const ISSUES = `${REPO}/issues`;

function example(files, file, note) {
  const code = files[file];
  if (typeof code !== "string") throw new Error(`missing examples/recipes/src/${file}`);
  return `<figure class="code-card cmp-code"><figcaption><span>${escText(file.split("/").pop())}</span><span class="cmp-note">${note} · ${external(`${SRC}/${file}`, "source")}</span></figcaption><pre><code>${highlight(code.trimEnd(), "ts")}</code></pre></figure>`;
}

/** Escaped text with `code` and [links](/path); outside links open in a new tab. */
const md = (text) =>
  inline(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) =>
    href.startsWith("http") ? external(href, label) : `<a href="${href}">${label}</a>`,
  );
const p = (text) => `<p>${md(text)}</p>`;

// The two tracks: one input, a switch, an ok line and an err line.
const TRACKS = `<figure class="post-tracks">
        <svg viewBox="0 0 640 150" role="img" aria-labelledby="tracks-t">
          <title id="tracks-t">One track splits into two: values go along the ok track through parse, validate and shape; a failure switches to the err track and skips every later step.</title>
          <path d="M20 75H150" class="t-in"/>
          <path d="M150 75C190 75 200 35 240 35H620" class="t-ok"/>
          <path d="M150 75C190 75 200 115 240 115H620" class="t-err"/>
          <circle cx="20" cy="75" r="7" class="n-in"/><circle cx="150" cy="75" r="9" class="n-in"/>
          <circle cx="330" cy="35" r="8" class="n-ok"/><circle cx="450" cy="35" r="8" class="n-ok"/><circle cx="570" cy="35" r="8" class="n-ok"/>
          <circle cx="570" cy="115" r="8" class="n-err"/>
          <text x="330" y="16">fetch</text><text x="450" y="16">validate</text><text x="570" y="16">shape</text>
          <text x="250" y="140" class="l-err">err: skips the rest</text><text x="250" y="60" class="l-ok">ok</text>
        </svg>
        <figcaption>Each step runs on the ok track. The first failure switches to the err track, and nothing after it runs until you handle it.</figcaption>
      </figure>`;

/**
 * The post. `files` maps paths under examples/recipes/src/ to their code;
 * `facts` holds the numbers it quotes.
 */
export function renderPost(files, { packages, tests, gzAll, gzResult, recipes }) {
  const n = word(packages);
  const kb = (gzAll / 1024).toFixed(1);
  const throwing = example(files, "blog/throwing.ts", "tested");
  const result = example(files, "compare/result.ts", "tested");
  const loadUser = example(files, "blog/safe-path.ts", "tested with a fake fetch");

  return (
    head({
      title: `${POST.title} · BetterJS`,
      description: lede(packages),
      path: POST_PATH,
      image: "/assets/cards/social.png",
      imageAlt:
        "BetterJS: the safe path is the default path, with a track that splits into ok and err",
      type: "article",
    }) +
    bodyStart(POST_PATH) +
    `
    <main id="main" class="section post">
      <article aria-labelledby="post-h">
        <p class="kick">// blog · <time datetime="${POST.date}">${new Date(`${POST.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></p>
        <h1 class="api-h" id="post-h">${escText(POST.title)}.</h1>
        <p class="sub">${inline(lede(packages))}</p>

        <h2 id="problem">The problem: <code>throw</code> is invisible</h2>
        ${p("Here is a function that reads a port number:")}
        ${throwing}
        ${p("Its type says it returns a `number`. It doesn't say “or throws”. Callers find that out by reading the body, or in production. When they do catch it, strict TypeScript types the caught value as `unknown`, because anything can be thrown. In async code it's worse: a missing `await` or `.catch` turns the failure into an unhandled rejection, far from where it started.")}
        ${p("None of this is a bug in your code. It's what exceptions are: a second exit from every function, which the type system doesn't track.")}

        <h2 id="tracks">Two tracks, both in the type</h2>
        ${p("Every call has two outcomes: it works, or it fails. A `Result` puts both in the return type. `Result<number, string>` is either `{ ok: true, value }` or `{ ok: false, error }`: a plain object you can log, store or send.")}
        ${result}
        ${p("Now the failure is part of the signature, and the error has a type. `map` and `andThen` run the next step only on the ok track; an err passes through untouched. You decide what to do once, at the end, with `match` or `if (result.ok)`.")}
        ${TRACKS}

        <h2 id="one-type">One type, ${n} packages</h2>
        ${p("The idea isn't new: Rust and Swift build it in, and libraries like neverthrow bring it to TypeScript. What BetterJS adds is consistency. Validation, retries, timeouts, date parsing and HTTP calls all return the same `Result`, so a whole job can stay on one track.")}
        ${p("Here is a real one: fetch a user with retries and a deadline per attempt, validate the JSON, and shape it for the UI.")}
        ${loadUser}
        ${p("There is no try/catch. `@betterjs-dev/http` aborts an attempt that runs past its deadline, retries what is safe to retry, and hands back an err with the kind of failure (`network`, `timeout`, `status`, `validation`…) instead of throwing. Nothing escapes `loadUser`. The caller gets `Result<Profile, string>` and has to look at both cases before it can use the profile.")}
        ${p("The [call an API recipe](/docs/recipes/call-api/) turns each kind of failure into a message for the user, and the [fetch with retries recipe](/docs/recipes/fetch-retry/) shows how the same thing is built by hand.")}

        <h2 id="not">What it isn't</h2>
        <ul>
          <li>${md(`Not a framework. ${capital(n)} separate packages; install one. \`@betterjs-dev/result\` is ${gzResult} bytes minified and gzipped, all ${n} together are ${kb} KB, and none of them has a runtime dependency.`)}</li>
          <li>${md("Not the deepest library in any one area. zod has more built-in checks, neverthrow more Result helpers, date-fns locales and time zones. The [comparison page](/docs/compare/) says when to pick them instead.")}</li>
          <li>${md("Not 1.0 yet. It's 0.x: the API can still change, and every change is in the changelogs.")}</li>
        </ul>

        <h2 id="numbers">The numbers</h2>
        <ul>
          <li>${packages} packages, ${tests} tests, and type tests that fail CI when a type stops doing what it promises.</li>
          <li>${kb} KB minified and gzipped for all ${n}; zero runtime dependencies.</li>
          <li>Published to npm with provenance; MIT licence.</li>
        </ul>

        <h2 id="try">Try it</h2>
        <ul>
          <li>Run it in your browser, nothing to install: <a href="/play/">the playground</a>.</li>
          <li>Moving existing code: <a href="/docs/migrate/try-catch/">from try/catch</a>, <a href="/docs/migrate/zod/">from zod</a>.</li>
          <li>${capital(word(recipes))} tested <a href="/docs/recipes/">recipes</a> and the <a href="/docs/api/">API reference</a>.</li>
          <li><code>npm install @betterjs-dev/result</code>, and the source on ${external(REPO, "GitHub")}.</li>
        </ul>
        ${p(`Questions, criticism and bug reports are welcome: [open an issue](${ISSUES}).`)}
      </article>
    </main>
` +
    BODY_END
  );
}

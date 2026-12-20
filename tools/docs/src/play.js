// The playground page (/play/) and its two generated assets:
//   play/sucrase.js   sucrase's TypeScript transform, built into one browser file
//   play/packages.js  every BetterJS package as one module source string each
// Both load only when someone presses Run. Starters are tested files in
// examples/recipes/src/play/.

import path from "node:path";
import { build } from "esbuild";
import { BODY_END, bodyStart, escAttr, escText, head } from "./pages.js";

export const PLAY_PATH = "/play/";

const SCRIPT = '<script type="module" src="/js/play.js"></script>';

/** JSON safe to put inside a <script> element. */
const scriptJson = (value) =>
  JSON.stringify(value).replace(
    /[<\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

/** The playground page. `versions` maps package id to its version. */
export function renderPlayPage(starters, versions) {
  const first = starters[0];
  const options = starters
    .map((s) => `<option value="${escAttr(s.slug)}">${escText(s.title)}</option>`)
    .join("");
  const available = Object.entries(versions)
    .map(([id, v]) => `${id} ${v}`)
    .join(", ");

  return (
    head({
      title: "Playground · BetterJS",
      description:
        "Run TypeScript with any BetterJS package in your browser. Nothing is installed and nothing is sent anywhere.",
      path: PLAY_PATH,
      image: "/assets/cards/social.png",
      imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
    }) +
    bodyStart(PLAY_PATH) +
    `
    <main id="main" class="section play">
      <p class="kick">// playground</p>
      <h1 class="api-h">Try it here.</h1>
      <p class="sub">Write TypeScript with any BetterJS package and run it in your browser. Nothing is installed, and your code is never sent anywhere.</p>
      <div class="play-grid">
        <section class="play-pane" aria-labelledby="play-code-h">
          <div class="play-bar">
            <h2 class="play-title" id="play-code-h">playground.ts</h2>
            <label class="sr" for="play-starter">Example</label>
            <select id="play-starter">${options}</select>
            <span class="spacer"></span>
            <button class="play-btn" id="play-share" type="button">share</button>
            <button class="play-btn play-run" id="play-run" type="button" aria-keyshortcuts="Control+Enter Meta+Enter">run <span aria-hidden="true">▶</span></button>
          </div>
          <textarea id="play-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="TypeScript code. Control or Command plus Enter runs it.">${escText(first.code)}</textarea>
        </section>
        <section class="play-pane" aria-labelledby="play-out-h">
          <div class="play-bar">
            <h2 class="play-title" id="play-out-h">output</h2>
            <span class="play-status" id="play-status" role="status"></span>
            <span class="spacer"></span>
            <button class="play-btn" id="play-clear" type="button">clear</button>
          </div>
          <pre class="play-out" id="play-out" tabindex="0" aria-live="polite" aria-labelledby="play-out-h"><span class="play-hint">Press run (Ctrl+Enter) to see the output here.</span></pre>
        </section>
      </div>
      <ul class="play-notes">
        <li>Your code runs in a Web Worker in this tab: it can't touch this page, and it is stopped after 5 seconds.</li>
        <li>Types are removed with <a href="https://github.com/alangpierce/sucrase" target="_blank" rel="noopener">sucrase ↗<span class="sr"> (opens in a new tab)</span></a>, not checked. Run <code>tsc</code> in your own project for type errors. The first run downloads it (47 KB gzipped).</li>
        <li>Every BetterJS package can be imported, at the versions on npm: ${escText(available)}. Other packages are not available here.</li>
        <li><b>share</b> puts your code in the link after <code>#</code>, which browsers never send to the server.</li>
      </ul>
      <noscript><p class="play-notes">The playground needs JavaScript.</p></noscript>
      <script type="application/json" id="play-starters">${scriptJson(starters)}</script>
    </main>
` +
    BODY_END.replace("  </body>", `    ${SCRIPT}\n  </body>`)
  );
}

async function bundle(options) {
  const result = await build({
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    minify: true,
    write: false,
    legalComments: "eof",
    logLevel: "silent",
    ...options,
  });
  return result.outputFiles[0].text;
}

/**
 * The playground's generated files, by path under site/. `ids` are the
 * package folder names; packages must be built first (dist/).
 */
export async function buildPlayAssets(root, ids, versions) {
  const sucrase = await bundle({
    stdin: {
      contents: 'export { transform } from "sucrase";',
      resolveDir: path.join(root, "tools", "docs"),
    },
  });

  const sources = {};
  for (const id of ids) {
    sources[`@betterjs-dev/${id}`] = await bundle({
      entryPoints: [path.join(root, "packages", id, "dist", "index.js")],
      external: ["@betterjs-dev/*"],
    });
  }
  const packages =
    "// Generated by tools/docs (pnpm docs:build) from packages/*/dist. Do not edit.\n" +
    `export const VERSIONS = ${JSON.stringify(versions)};\n` +
    `export const SOURCES = ${JSON.stringify(sources)};\n`;

  return new Map([
    ["play/sucrase.js", sucrase],
    ["play/packages.js", packages],
  ]);
}

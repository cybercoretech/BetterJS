// Recipe pages: each recipe is a real, tested file in examples/recipes/src.
// The header comment gives the title and intro; the rest of the file is shown
// as is, with the test beside it, so the code on the site is the code CI runs.

import { LINES, PACKAGES } from "../../../site/js/packages.js";
import { highlight } from "../../../site/js/highlight.js";
import { API_BASE } from "./model.js";
import { BODY_END, bodyStart, escAttr, escText, external, head } from "./pages.js";

export const RECIPES_BASE = "/docs/recipes/";

const REPO = "https://github.com/cybercoretech/BetterJS";
const SRC = `${REPO}/blob/main/examples/recipes/src`;

const PKG = Object.fromEntries(PACKAGES.map((p) => [p.id, p]));
const colorOf = (id) => LINES.find((l) => l.id === PKG[id]?.line)?.color ?? "muted";

const IMPORT = /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+"@betterjs-dev\/([a-z-]+)";/gm;

/** Splits a recipe file into title, intro paragraphs, code and BetterJS imports. */
export function parseRecipe(slug, source) {
  const match = source.match(/^\/\*\*\n([\s\S]*?)\n\s*\*\/\n/);
  if (!match) throw new Error(`${slug}: a recipe must start with a /** header comment */`);

  const lines = match[1].split("\n").map((l) => l.replace(/^\s*\* ?/, ""));
  const title = lines.shift().trim();
  if (!title) throw new Error(`${slug}: the header comment's first line is the title`);

  const intro = lines
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  const code = source.slice(match[0].length);
  const imports = [...code.matchAll(IMPORT)].map(([, , names, pkg]) => ({
    pkg,
    names: names
      .split(",")
      .map((n) => n.trim().replace(/^type\s+/, ""))
      .filter(Boolean),
  }));

  return { slug, title, intro, code, imports };
}

/** Escapes text and turns `backticks` into <code>. */
const inline = (s) => escText(s).replace(/`([^`]+)`/g, "<code>$1</code>");

const firstSentence = (p) => (p.match(/^.*?[.!?](?=\s|$)/) ?? [p])[0];

const pkgTags = (recipe) =>
  recipe.imports
    .map(({ pkg }) => `<span class="rcp-pkg" style="--c: var(--${colorOf(pkg)})">${pkg}</span>`)
    .join("");

const number = (recipes, recipe) => String(recipes.indexOf(recipe) + 1).padStart(2, "0");

function codeCard(file, code, label) {
  return `<figure class="code-card"><figcaption><span>${file}</span><button class="copy" type="button" data-copy="${escAttr(code)}">copy<span class="sr"> ${label}</span></button></figcaption><pre><code>${highlight(code.trimEnd(), "ts")}</code></pre></figure>`;
}

/** The page for one recipe. `test` is the source of its test file. */
export function renderRecipePage(recipe, { test, recipes }) {
  const at = recipes.indexOf(recipe);
  const prev = recipes[at - 1];
  const next = recipes[at + 1];
  const path = `${RECIPES_BASE}${recipe.slug}/`;
  const uses = recipe.imports
    .flatMap(({ pkg, names }) =>
      names.map(
        (n) =>
          `<li style="--c: var(--${colorOf(pkg)})"><a href="${API_BASE}${pkg}/#${escAttr(n)}">${escText(n)}</a></li>`,
      ),
    )
    .join("");
  const pager = [
    prev
      ? `<a class="rcp-prev" href="${RECIPES_BASE}${prev.slug}/"><small>← previous</small>${escText(prev.title)}</a>`
      : "<span></span>",
    next
      ? `<a class="rcp-next" href="${RECIPES_BASE}${next.slug}/"><small>next →</small>${escText(next.title)}</a>`
      : `<a class="rcp-next" href="${RECIPES_BASE}"><small>all recipes →</small>Back to the list</a>`,
  ].join("");

  return (
    head({
      title: `${recipe.title} · BetterJS recipes`,
      description: firstSentence(recipe.intro[0] ?? recipe.title).replaceAll("`", ""),
      path,
      image: "/assets/cards/social.png",
      imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
    }) +
    bodyStart(RECIPES_BASE) +
    `
    <main id="main" class="section rcp">
      <p class="kick"><a href="${RECIPES_BASE}">// recipes</a> · ${number(recipes, recipe)}</p>
      <h1 class="api-h rcp-h">${escText(recipe.title)}</h1>
      <div class="rcp-intro">${recipe.intro.map((p) => `<p>${inline(p)}</p>`).join("")}</div>
      <div class="rcp-uses"><p class="api-label">uses</p><ul class="api-chips">${uses}</ul></div>
      ${codeCard(`${recipe.slug}.ts`, recipe.code, "recipe")}
      <details class="rcp-test">
        <summary>The test that checks it <span>${recipe.slug}.test.ts</span></summary>
        ${codeCard(`${recipe.slug}.test.ts`, test, "test")}
      </details>
      <p class="api-links">${external(`${SRC}/${recipe.slug}.ts`, "recipe source")} ${external(`${SRC}/${recipe.slug}.test.ts`, "test source")}</p>
      <nav class="rcp-pager" aria-label="Recipes">${pager}</nav>
    </main>
` +
    BODY_END
  );
}

/** The list of recipes. */
export function renderRecipesIndex(recipes) {
  const items = recipes
    .map(
      (r) =>
        `<li><a href="${RECIPES_BASE}${r.slug}/"><span class="rcp-n">${number(recipes, r)}</span><span class="rcp-t"><b>${escText(r.title)}</b><small>${inline(firstSentence(r.intro[0] ?? ""))}</small></span><span class="rcp-pkgs">${pkgTags(r)}</span></a></li>`,
    )
    .join("\n        ");

  return (
    head({
      title: "Recipes · BetterJS",
      description: `${recipes.length} everyday tasks solved with BetterJS. Every recipe is a real file with a test, run on every commit.`,
      path: RECIPES_BASE,
      image: "/assets/cards/social.png",
      imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
    }) +
    bodyStart(RECIPES_BASE) +
    `
    <main id="main" class="section api-home rcp-home">
      <p class="kick">// recipes</p>
      <h1 class="api-h">Real tasks. Tested code.</h1>
      <p class="sub">${recipes.length} everyday jobs, start to finish. Each recipe is a real file in the repo with a test beside it that runs on every commit, so the code you copy works with the version you install.</p>
      <p class="rcp-migrate">Moving existing code over? See the <a href="/docs/migrate/try-catch/">try/catch</a> and <a href="/docs/migrate/zod/">zod</a> migration guides.</p>
      <ol class="rcp-list">
        ${items}
      </ol>
    </main>
` +
    BODY_END
  );
}

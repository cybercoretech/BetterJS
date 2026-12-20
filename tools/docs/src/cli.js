// Generates site/docs/: the API reference (site/docs/api/) from the package
// sources, the recipes (site/docs/recipes/) from examples/recipes, and the
// comparison page (site/docs/compare/) with its tested files from
// examples/recipes/src/compare.
//
//   pnpm docs:build           write the pages (`pnpm docs:api` is the same command)
//   pnpm docs:build --check   write nothing; fail if the pages on disk are stale
//
// Both modes also fail when an internal link points at a missing anchor, when
// a recipe has no test or is missing from examples/recipes/recipes.json, or
// when site/js/packages.js disagrees with the code about export counts or
// versions. Run `pnpm build` first: packages resolve each other through dist.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Application, LogLevel } from "typedoc";
import { PACKAGES } from "../../../site/js/packages.js";
import { API_BASE, buildModel } from "./model.js";
import { checkLinks, renderIndexPage, renderPackagePage } from "./pages.js";
import { RECIPES_BASE, parseRecipe, renderRecipePage, renderRecipesIndex } from "./recipes.js";
import { COMPARE_PATH, COMPARISONS, renderComparePage } from "./compare.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OUT = path.join(ROOT, "site", "docs");
const RECIPES = path.join(ROOT, "examples", "recipes");
const check = process.argv.includes("--check");

async function convert() {
  const app = await Application.bootstrap({
    entryPointStrategy: "packages",
    entryPoints: [path.join(ROOT, "packages", "*").replaceAll("\\", "/")],
    packageOptions: {
      entryPoints: ["src/index.ts"],
      excludeExternals: true,
      sourceLinkTemplate: "https://github.com/cybercoretech/BetterJS/blob/main/{path}#L{line}",
      gitRevision: "main",
    },
    logLevel: LogLevel.Error,
  });
  const project = await app.convert();
  if (!project) throw new Error("TypeDoc failed to convert the packages (see errors above)");
  return app.serializer.projectToObject(project, ROOT);
}

function versions() {
  const out = {};
  for (const dir of fs.readdirSync(path.join(ROOT, "packages"))) {
    const file = path.join(ROOT, "packages", dir, "package.json");
    if (fs.existsSync(file)) out[dir] = JSON.parse(fs.readFileSync(file, "utf8")).version;
  }
  return out;
}

/** Problems where the landing page data disagrees with the code. */
function siteDataProblems(model) {
  const problems = [];
  for (const pkg of model.packages) {
    const site = PACKAGES.find((p) => p.id === pkg.id);
    if (!site) {
      problems.push(`site/js/packages.js has no entry for ${pkg.id}`);
      continue;
    }
    if (site.exports !== pkg.exportCount) {
      problems.push(
        `site/js/packages.js: ${pkg.id} exports is ${site.exports}, the code has ${pkg.exportCount}`,
      );
    }
    if (site.version !== pkg.version) {
      problems.push(
        `site/js/packages.js: ${pkg.id} version is ${site.version}, package.json has ${pkg.version}`,
      );
    }
  }
  return problems;
}

/** Reads the recipes in their listed order; problems for missing tests or listings. */
function readRecipes() {
  const dir = path.join(RECIPES, "src");
  const { order } = JSON.parse(fs.readFileSync(path.join(RECIPES, "recipes.json"), "utf8"));
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .map((f) => f.slice(0, -3));
  const problems = [
    ...files
      .filter((s) => !order.includes(s))
      .map((s) => `examples/recipes/src/${s}.ts is not listed in recipes.json`),
    ...order
      .filter((s) => !files.includes(s))
      .map((s) => `recipes.json lists ${s}, but src/${s}.ts does not exist`),
    ...files
      .filter((s) => !fs.existsSync(path.join(dir, `${s}.test.ts`)))
      .map((s) => `examples/recipes/src/${s}.ts has no ${s}.test.ts`),
  ];
  if (problems.length) return { recipes: [], tests: {}, problems };
  const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
  return {
    recipes: order.map((s) => parseRecipe(s, read(`${s}.ts`))),
    tests: Object.fromEntries(order.map((s) => [s, read(`${s}.test.ts`)])),
    problems,
  };
}

/** The tested BetterJS side of each comparison, by id. */
function compareFiles() {
  const dir = path.join(RECIPES, "src", "compare");
  return Object.fromEntries(
    COMPARISONS.filter((c) => fs.existsSync(path.join(dir, `${c.id}.ts`))).map((c) => [
      c.id,
      fs.readFileSync(path.join(dir, `${c.id}.ts`), "utf8"),
    ]),
  );
}

function render(model, { recipes, tests }) {
  const pages = new Map([[API_BASE, renderIndexPage(model)]]);
  for (const pkg of model.packages)
    pages.set(`${API_BASE}${pkg.id}/`, renderPackagePage(model, pkg));
  pages.set(RECIPES_BASE, renderRecipesIndex(recipes));
  for (const r of recipes)
    pages.set(`${RECIPES_BASE}${r.slug}/`, renderRecipePage(r, { test: tests[r.slug], recipes }));
  pages.set(COMPARE_PATH, renderComparePage(compareFiles()));
  return pages;
}

const fileFor = (urlPath) => path.join(OUT, urlPath.slice("/docs/".length), "index.html");

function listExisting(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith(".html"))
    .map((f) => path.join(dir, f));
}

const model = buildModel(await convert(), { versions: versions() });
const recipes = readRecipes();
const pages = render(model, recipes);
const problems = [
  ...recipes.problems,
  ...checkLinks(pages).map((b) => `broken link: ${b}`),
  ...siteDataProblems(model),
];

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}

const wanted = new Set([...pages.keys()].map(fileFor));
if (check) {
  const stale = [...pages]
    .filter(
      ([p, html]) => !fs.existsSync(fileFor(p)) || fs.readFileSync(fileFor(p), "utf8") !== html,
    )
    .map(([p]) => p);
  const extra = listExisting(OUT).filter((f) => !wanted.has(f));
  if (stale.length || extra.length) {
    console.error(
      [
        ...stale.map((p) => `✗ out of date: ${p}`),
        ...extra.map((f) => `✗ not generated: ${path.relative(ROOT, f)}`),
      ].join("\n") + "\nRun `pnpm build && pnpm docs:build` and commit site/docs.",
    );
    process.exit(1);
  }
  console.log(
    `✓ docs are up to date (${pages.size} pages: ${model.packages.reduce((n, p) => n + p.exportCount, 0)} exports, ${recipes.recipes.length} recipes)`,
  );
} else {
  for (const [p, html] of pages) {
    fs.mkdirSync(path.dirname(fileFor(p)), { recursive: true });
    fs.writeFileSync(fileFor(p), html);
  }
  for (const f of listExisting(OUT).filter((f) => !wanted.has(f))) {
    console.log(`note: ${path.relative(ROOT, f)} is no longer generated; delete it`);
  }
  console.log(`✓ wrote ${pages.size} pages to ${path.relative(ROOT, OUT)}`);
}

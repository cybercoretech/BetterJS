// Generates site/docs/: the API reference (site/docs/api/) from the package
// sources, the recipes (site/docs/recipes/) from examples/recipes, and the
// comparison page (site/docs/compare/) with its tested files from
// examples/recipes/src/compare, and the playground (site/play/: the page,
// sucrase built for the browser, and every package as a module source).
//
//   pnpm docs:build           write the pages (`pnpm docs:api` is the same command)
//   pnpm docs:build --check   write nothing; fail if the pages on disk are stale
//
// Both modes also fail when an internal link points at a missing anchor, when
// a recipe has no test or is missing from examples/recipes/recipes.json, or
// when site/js/packages.js disagrees with the code about export counts or
// sizes. It also writes site/js/versions.js from each package.json, so the site
// never keeps its own copy of the versions. Run `pnpm build` first: packages
// resolve each other through dist.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Application, LogLevel } from "typedoc";
import { GLYPH, GZ_ALL, LINES, PACKAGES, STATS } from "../../../site/js/packages.js";
import { cardInputs, cardProblems } from "./cards.js";
import { API_BASE, buildModel } from "./model.js";
import { checkLinks, renderIndexPage, renderPackagePage } from "./pages.js";
import { RECIPES_BASE, parseRecipe, renderRecipePage, renderRecipesIndex } from "./recipes.js";
import { COMPARE_PATH, COMPARISONS, renderComparePage } from "./compare.js";
import { PLAY_PATH, buildPlayAssets, renderPlayPage } from "./play.js";
import { GUIDES, MIGRATE_BASE, renderGuidePage, renderMigrateIndex } from "./migrate.js";
import { measureSizes } from "./sizes.js";
import { POST_PATH, renderPost } from "./blog.js";
import { newest, renderVersions } from "./versions.js";
import { fillLanding, landingProblems } from "./landing.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SITE = path.join(ROOT, "site");
const OUT_DIRS = [path.join(SITE, "docs"), path.join(SITE, "play"), path.join(SITE, "blog")];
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

/** The landing page as it is on disk. */
const landingOnDisk = () => fs.readFileSync(path.join(SITE, "index.html"), "utf8");

/** STATS with the version taken from each package.json now, not from the
 * versions.js on disk, which a release regenerates in the same run. */
const freshStats = (versions) => ({ ...STATS, version: newest(Object.values(versions)) });

/** Problems where the landing page data disagrees with the code. With
 * --check the page on disk is checked; otherwise the one about to be written,
 * so only a data-stat the data doesn't have is reported. */
function siteDataProblems(model, sizes, landing) {
  const versions = Object.fromEntries(model.packages.map((p) => [p.id, p.version]));
  const problems = landingProblems(landing, freshStats(versions));
  const drawn = path.join(SITE, "assets", "cards", "inputs.json");
  problems.push(
    ...cardProblems(
      fs.existsSync(drawn) ? JSON.parse(fs.readFileSync(drawn, "utf8")) : undefined,
      cardInputs(PACKAGES, LINES, STATS, GLYPH),
    ),
  );
  if (GZ_ALL !== sizes.all)
    problems.push(`site/js/packages.js: GZ_ALL is ${GZ_ALL}, the build measures ${sizes.all}`);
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
    if (site.gz !== sizes[pkg.id]) {
      problems.push(
        `site/js/packages.js: ${pkg.id} gz is ${site.gz}, the build measures ${sizes[pkg.id]} (min + gzip)`,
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

/** The tested files of every migration guide step, by path under src/migrate/. */
function migrateFiles() {
  const dir = path.join(RECIPES, "src", "migrate");
  const wanted = GUIDES.flatMap((g) => g.steps.flatMap((s) => [s.after, s.beforeFile])).filter(
    Boolean,
  );
  return Object.fromEntries(
    wanted
      .filter((f) => fs.existsSync(path.join(dir, f)))
      .map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]),
  );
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

/** The playground starters, in the order listed in recipes.json. */
function readStarters() {
  const dir = path.join(RECIPES, "src", "play");
  const { play } = JSON.parse(fs.readFileSync(path.join(RECIPES, "recipes.json"), "utf8"));
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .map((f) => f.slice(0, -3));
  const problems = [
    ...files
      .filter((s) => !play.includes(s))
      .map((s) => `examples/recipes/src/play/${s}.ts is not listed under "play" in recipes.json`),
    ...play
      .filter((s) => !files.includes(s))
      .map((s) => `recipes.json lists play starter ${s}, but src/play/${s}.ts does not exist`),
  ];
  const starters = problems.length
    ? []
    : play.map((slug) => {
        const { title, code } = parseRecipe(
          slug,
          fs.readFileSync(path.join(dir, `${slug}.ts`), "utf8"),
        );
        return { slug, title, code };
      });
  return { starters, problems };
}

function render(model, { recipes, tests }) {
  const pages = new Map([[API_BASE, renderIndexPage(model)]]);
  for (const pkg of model.packages)
    pages.set(`${API_BASE}${pkg.id}/`, renderPackagePage(model, pkg));
  pages.set(RECIPES_BASE, renderRecipesIndex(recipes));
  for (const r of recipes)
    pages.set(`${RECIPES_BASE}${r.slug}/`, renderRecipePage(r, { test: tests[r.slug], recipes }));
  pages.set(COMPARE_PATH, renderComparePage(compareFiles()));
  pages.set(MIGRATE_BASE, renderMigrateIndex());
  const migrate = migrateFiles();
  for (const g of GUIDES) pages.set(`${MIGRATE_BASE}${g.slug}/`, renderGuidePage(g, migrate));
  const src = (f) => path.join(RECIPES, "src", f);
  const postFiles = Object.fromEntries(
    ["blog/throwing.ts", "compare/result.ts", "blog/safe-path.ts"]
      .filter((f) => fs.existsSync(src(f)))
      .map((f) => [f, fs.readFileSync(src(f), "utf8")]),
  );
  pages.set(
    POST_PATH,
    renderPost(postFiles, {
      packages: PACKAGES.length,
      tests: PACKAGES.reduce((n, p) => n + p.tests, 0),
      gzAll: GZ_ALL,
      gzResult: PACKAGES.find((p) => p.id === "result").gz,
      recipes: recipes.length,
    }),
  );
  return pages;
}

/** Everything generated, by path under site/: pages, then playground assets. */
async function outputs(model, recipes, starters) {
  const files = new Map();
  for (const [urlPath, html] of render(model, recipes))
    files.set(`${urlPath.slice(1)}index.html`, html);
  const ids = model.packages.map((p) => p.id);
  const versions = Object.fromEntries(model.packages.map((p) => [p.id, p.version]));
  files.set(`${PLAY_PATH.slice(1)}index.html`, renderPlayPage(starters, versions));
  for (const [file, text] of await buildPlayAssets(ROOT, ids, versions)) files.set(file, text);
  files.set("js/versions.js", renderVersions(versions));
  files.set("index.html", fillLanding(landingOnDisk(), freshStats(versions)));
  return files;
}

const fileFor = (rel) => path.join(SITE, rel);

function listExisting() {
  return OUT_DIRS.filter((dir) => fs.existsSync(dir)).flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .filter((f) => f.endsWith(".html") || f.endsWith(".js"))
      .map((f) => path.join(dir, f)),
  );
}

const model = buildModel(await convert(), { versions: versions() });
const recipes = readRecipes();
const { starters, problems: starterProblems } = readStarters();
const files = await outputs(model, recipes, starters);
const htmlPages = new Map(
  [...files]
    .filter(([f]) => f.endsWith(".html") && f !== "index.html")
    .map(([f, html]) => [`/${f.slice(0, -"index.html".length)}`, html]),
);
const problems = [
  ...recipes.problems,
  ...starterProblems,
  ...checkLinks(htmlPages).map((b) => `broken link: ${b}`),
  ...siteDataProblems(
    model,
    await measureSizes(
      ROOT,
      model.packages.map((p) => p.id),
    ),
    check ? landingOnDisk() : files.get("index.html"),
  ),
];

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}

const wanted = new Set([...files.keys()].map(fileFor));
const summary = `${htmlPages.size} pages + ${[...files.keys()].filter((f) => f.startsWith(PLAY_PATH.slice(1)) && !f.endsWith(".html")).length} playground files + versions.js + landing numbers: ${model.packages.reduce((n, p) => n + p.exportCount, 0)} exports, ${recipes.recipes.length} recipes, ${GUIDES.length} guides, ${starters.length} starters`;
if (check) {
  const stale = [...files]
    .filter(
      ([f, text]) => !fs.existsSync(fileFor(f)) || fs.readFileSync(fileFor(f), "utf8") !== text,
    )
    .map(([f]) => f);
  const extra = listExisting().filter((f) => !wanted.has(f));
  if (stale.length || extra.length) {
    console.error(
      [
        ...stale.map((f) => `✗ out of date: site/${f}`),
        ...extra.map((f) => `✗ not generated: ${path.relative(ROOT, f)}`),
      ].join("\n") +
        "\nRun `pnpm build && pnpm docs:build` and commit site/docs, site/play and site/js/versions.js.",
    );
    process.exit(1);
  }
  console.log(`✓ docs are up to date (${summary})`);
} else {
  for (const [f, text] of files) {
    fs.mkdirSync(path.dirname(fileFor(f)), { recursive: true });
    fs.writeFileSync(fileFor(f), text);
  }
  for (const f of listExisting().filter((f) => !wanted.has(f))) {
    console.log(`note: ${path.relative(ROOT, f)} is no longer generated; delete it`);
  }
  console.log(`✓ wrote ${summary}`);
}

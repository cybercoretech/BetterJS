// Generates the API reference into site/docs/api/ from the package sources.
//
//   pnpm docs:api            write the pages
//   pnpm docs:api --check    write nothing; fail if the pages on disk are stale
//
// Both modes also fail when an internal link points at a missing anchor, or
// when site/js/packages.js disagrees with the code about export counts or
// versions. Run `pnpm build` first: packages resolve each other through dist.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Application, LogLevel } from "typedoc";
import { PACKAGES } from "../../../site/js/packages.js";
import { API_BASE, buildModel } from "./model.js";
import { checkLinks, renderIndexPage, renderPackagePage } from "./pages.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OUT = path.join(ROOT, "site", "docs", "api");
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

function render(model) {
  const pages = new Map([[API_BASE, renderIndexPage(model)]]);
  for (const pkg of model.packages)
    pages.set(`${API_BASE}${pkg.id}/`, renderPackagePage(model, pkg));
  return pages;
}

const fileFor = (urlPath) => path.join(OUT, urlPath.slice(API_BASE.length), "index.html");

function listExisting(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith(".html"))
    .map((f) => path.join(dir, f));
}

const model = buildModel(await convert(), { versions: versions() });
const pages = render(model);
const problems = [...checkLinks(pages).map((b) => `broken link: ${b}`), ...siteDataProblems(model)];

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
      ].join("\n") + "\nRun `pnpm build && pnpm docs:api` and commit site/docs/api.",
    );
    process.exit(1);
  }
  console.log(
    `✓ API reference is up to date (${pages.size} pages, ${model.packages.reduce((n, p) => n + p.exportCount, 0)} exports)`,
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

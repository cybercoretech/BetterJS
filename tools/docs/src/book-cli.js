// Writes the BetterJS handbook for the Cybercore master documentation:
//
//   pnpm docs:book                 write it to tools/docs/dist/book/
//   pnpm docs:book --out <dir>     write it somewhere else
//
// <dir> gets the pages and SUMMARY.part.md, the entries to paste into the
// master docs' SUMMARY.md (the pages go under other/betterjs/ there). It
// reads the site pages on disk, so run `pnpm docs:build` first when the code
// changed. Fails when a page is missing or a link between pages is broken.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGES, STATS } from "../../../site/js/packages.js";
import { GUIDES } from "./migrate.js";
import { bookLinkProblems, buildBook, renderSummary } from "./book.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BASE = "other/betterjs";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");

const at = process.argv.indexOf("--out");
const out =
  at > 0 ? path.resolve(process.argv[at + 1]) : path.join(ROOT, "tools", "docs", "dist", "book");

/** The README's quick start, without its heading. */
function quickStart() {
  const m = /^## [^\n]*Quick start\n([\s\S]*?)\n---\n/m.exec(read("README.md"));
  if (!m) throw new Error("README.md has no '## … Quick start' section ending in ---");
  return m[1].trim();
}

const { order } = JSON.parse(read("examples", "recipes", "recipes.json"));
const sitePages = {};
const sitePath = (p) => {
  const file = path.join(ROOT, "site", p, "index.html");
  if (fs.existsSync(file)) sitePages[p] = fs.readFileSync(file, "utf8");
};
["/blog/safe-path/", "/docs/recipes/", "/docs/migrate/", "/docs/compare/"].forEach(sitePath);
order.forEach((s) => sitePath(`/docs/recipes/${s}/`));
GUIDES.forEach((g) => sitePath(`/docs/migrate/${g.slug}/`));

const book = buildBook({
  packages: PACKAGES,
  stats: STATS,
  versions: Object.fromEntries(
    PACKAGES.map((p) => [p.id, JSON.parse(read("packages", p.id, "package.json")).version]),
  ),
  quickStart: quickStart(),
  readmes: Object.fromEntries(PACKAGES.map((p) => [p.id, read("packages", p.id, "README.md")])),
  stability: read("STABILITY.md"),
  contributing: read("CONTRIBUTING.md"),
  sitePages,
  recipes: order,
  guides: GUIDES.map((g) => g.slug),
});

const problems = bookLinkProblems(book);
if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}

// Writes only; nothing is deleted. A page no longer generated is named, so
// it can be removed by hand.
for (const [page, text] of book) {
  fs.mkdirSync(path.dirname(path.join(out, page)), { recursive: true });
  fs.writeFileSync(path.join(out, page), text);
}
fs.writeFileSync(path.join(out, "SUMMARY.part.md"), renderSummary(book, BASE));
for (const f of fs.readdirSync(out, { recursive: true })) {
  const page = f.split(path.sep).join("/");
  if (page.endsWith(".md") && page !== "SUMMARY.part.md" && !book.has(page))
    console.log(`note: ${page} is no longer generated; delete it`);
}
console.log(`✓ wrote ${book.size} pages + SUMMARY.part.md to ${path.relative(ROOT, out) || out}`);

// The BetterJS handbook for the Cybercore master documentation (an mdBook).
// Its pages come from what already exists, so there is nothing to keep in
// step by hand:
//
//   - the site's generated pages (the launch post, recipes, migration guides
//     and comparison), converted from their HTML;
//   - the package READMEs, STABILITY.md, CONTRIBUTING.md and the README's
//     quick start;
//   - the package data in site/js/packages.js, for the overview.
//
// The full API reference stays on betterjs.pages.dev; every package page
// links to it. `pnpm docs:book` (book-cli.js) writes the pages and a SUMMARY
// fragment for the master docs.

export const SITE_URL = "https://betterjs.pages.dev";
const REPO_BLOB = "https://github.com/cybercoretech/BetterJS/blob/main";

// ── Links ───────────────────────────────────────────────────────────────────

/** Book page for a site path, or undefined when the page is not in the book. */
function bookPageFor(sitePath) {
  if (sitePath === "/blog/safe-path/") return "concepts.md";
  if (sitePath === "/docs/compare/") return "choosing.md";
  const m = sitePath.match(/^\/docs\/(recipes|migrate)\/(?:([a-z0-9-]+)\/)?$/);
  if (m) return `${m[1]}/${m[2] ?? "index"}.md`;
  return undefined;
}

/** A link from one book page to another, relative to the first. */
export function relativeLink(from, to) {
  const fromDirs = from.split("/").slice(0, -1);
  const toParts = to.split("/");
  let shared = 0;
  while (
    shared < fromDirs.length &&
    shared < toParts.length - 1 &&
    fromDirs[shared] === toParts[shared]
  )
    shared++;
  return [...fromDirs.slice(shared).map(() => ".."), ...toParts.slice(shared)].join("/");
}

/** Where a link on a site page should point from the book page `page`. */
export function siteLink(href, page) {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#")) return href;
  const [pathPart, hash] = href.split("#");
  const target = bookPageFor(pathPart);
  if (target) return relativeLink(page, target);
  return `${SITE_URL}${pathPart}${hash === undefined ? "" : `#${hash}`}`;
}

// ── HTML to Markdown ────────────────────────────────────────────────────────

const VOID = new Set(["br", "hr", "img", "meta", "link", "input", "source", "wbr"]);

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

function parseAttrs(text) {
  const attrs = {};
  for (const [, name, , dq, sq, bare] of text.matchAll(
    /([\w:-]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g,
  ))
    attrs[name.toLowerCase()] = decode(dq ?? sq ?? bare ?? "");
  return attrs;
}

/** Parses our own generated HTML (well-formed) into a tree. */
function parse(html) {
  const root = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+|<)/g;
  for (const [, close, open, attrs, selfClose, text] of html.matchAll(re)) {
    const top = stack[stack.length - 1];
    if (text !== undefined) top.children.push({ text: decode(text) });
    else if (open) {
      const node = { tag: open.toLowerCase(), attrs: parseAttrs(attrs), children: [] };
      top.children.push(node);
      if (!selfClose && !VOID.has(node.tag)) stack.push(node);
    } else if (close) {
      const tag = close.toLowerCase();
      const at = stack.findLastIndex((n) => n.tag === tag);
      if (at > 0) stack.length = at;
    }
  }
  return root;
}

const classes = (node) => (node.attrs?.class ?? "").split(/\s+/);
const DROP_TAGS = new Set(["nav", "button", "script", "style", "svg", "template"]);
const dropped = (node) =>
  node.tag &&
  (DROP_TAGS.has(node.tag) || classes(node).includes("sr") || classes(node).includes("kick"));

const textOf = (node) =>
  node.text !== undefined ? node.text : dropped(node) ? "" : node.children.map(textOf).join("");

const escText = (s) => s.replace(/</g, "&lt;").replace(/\*/g, "\\*");

/** The id mdBook gives a heading with this text. */
const headingId = (text) =>
  text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]/gu, "");

/** Site ids within the page being converted, mapped to mdBook heading ids. */
let anchors = new Map();

function collectAnchors(node, out = new Map()) {
  for (const c of node.children ?? []) {
    if (!c.tag) continue;
    if (c.attrs.id) {
      const heading = /^h[1-6]$/.test(c.tag) ? c : findHeading(c);
      if (heading) out.set(c.attrs.id, headingId(textOf(heading)));
    }
    collectAnchors(c, out);
  }
  return out;
}

function findHeading(node) {
  for (const c of node.children ?? []) {
    if (!c.tag) continue;
    if (/^h[1-6]$/.test(c.tag)) return c;
    const found = findHeading(c);
    if (found) return found;
  }
  return undefined;
}

const link = (href, page) =>
  href.startsWith("#") && anchors.has(href.slice(1))
    ? `#${anchors.get(href.slice(1))}`
    : siteLink(href, page);

/** Inline Markdown for a list of nodes, whitespace collapsed. */
function inline(nodes, page) {
  let out = "";
  for (const node of nodes) {
    if (node.text !== undefined) {
      out += escText(node.text.replace(/\s+/g, " "));
      continue;
    }
    if (dropped(node)) continue;
    const inner = () => inline(node.children, page);
    if (classes(node).includes("api-label")) {
      const label = textOf(node).trim();
      out += `**${label[0].toUpperCase()}${label.slice(1)}:**`;
      continue;
    }
    switch (node.tag) {
      case "code":
        out += `\`${textOf(node).replace(/\s+/g, " ")}\``;
        break;
      case "a": {
        const label = inner().trim();
        if (label) out += node.attrs.href ? `[${label}](${link(node.attrs.href, page)})` : label;
        break;
      }
      case "b":
      case "strong":
        out += `**${inner().trim()}**`;
        break;
      case "em":
      case "i":
        out += `*${inner().trim()}*`;
        break;
      case "br":
        out += " ";
        break;
      case "small":
        out = `${out.trimEnd()} (${inner().trim()})`;
        break;
      default:
        out += inner();
    }
  }
  return out;
}

const BLOCK = new Set([
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "pre",
  "figure",
  "table",
  "details",
  "div",
  "section",
  "article",
  "main",
  "header",
  "footer",
  "aside",
  "blockquote",
  "dl",
  "figcaption",
]);
const isBlock = (node) => node.tag && BLOCK.has(node.tag);

function fence(node) {
  const lang = /(?:lang|language)-(\w+)/.exec(
    `${node.attrs?.class ?? ""} ${node.children.find((c) => c.tag === "code")?.attrs?.class ?? ""}`,
  )?.[1];
  return `\`\`\`${lang ?? "ts"}\n${textOf(node).replace(/\n+$/, "")}\n\`\`\``;
}

function listBlock(node, page, indent) {
  const ordered = node.tag === "ol";
  let n = 0;
  return node.children
    .filter((c) => c.tag === "li")
    .map((li) => {
      const marker = ordered ? `${++n}. ` : "- ";
      const text = inline(
        li.children.filter((c) => !["ul", "ol"].includes(c.tag)),
        page,
      ).trim();
      const nested = li.children
        .filter((c) => c.tag === "ul" || c.tag === "ol")
        .map((l) => listBlock(l, page, indent + " ".repeat(marker.length)));
      return [`${indent}${marker}${text}`, ...nested].join("\n");
    })
    .join("\n");
}

function tableBlock(node, page) {
  const rows = [];
  const walk = (n) => {
    for (const c of n.children ?? []) {
      if (c.tag === "tr")
        rows.push(
          c.children
            .filter((x) => x.tag === "th" || x.tag === "td")
            .map((x) => inline(x.children, page).trim().replace(/\|/g, "\\|")),
        );
      else if (c.tag) walk(c);
    }
  };
  walk(node);
  if (!rows.length) return [];
  const [head, ...body] = rows;
  return [
    [
      `| ${head.join(" | ")} |`,
      `| ${head.map(() => "---").join(" | ")} |`,
      ...body.map((r) => `| ${r.join(" | ")} |`),
    ].join("\n"),
  ];
}

function figureBlock(node, page) {
  const caption = node.children.find((c) => c.tag === "figcaption");
  const pre = node.children.find((c) => c.tag === "pre");
  if (pre) {
    const parts = (caption?.children ?? []).filter((c) => c.tag && !dropped(c));
    const [name, ...notes] = parts;
    const label = [
      name ? `\`${textOf(name).trim()}\`` : "",
      ...notes.map((p) => inline(p.children, page).trim()),
    ]
      .filter(Boolean)
      .join(" · ");
    return [...(label ? [label] : []), fence(pre)];
  }
  const rest = node.children.filter((c) => c !== caption);
  const out = blocks(rest, page);
  const text = caption ? inline(caption.children, page).trim() : "";
  return text ? [...out, `*${text}*`] : out;
}

/** Markdown blocks for a list of nodes; loose inline content becomes a paragraph. */
function blocks(nodes, page) {
  const out = [];
  let run = [];
  const flush = () => {
    const text = inline(run, page).trim();
    if (text) out.push(text);
    run = [];
  };
  for (const node of nodes) {
    if (node.tag && dropped(node)) continue;
    if (!isBlock(node) && node.tag !== "pre") {
      run.push(node);
      continue;
    }
    flush();
    const h = /^h([1-6])$/.exec(node.tag);
    if (h) out.push(`${"#".repeat(Number(h[1]))} ${inline(node.children, page).trim()}`);
    else if (node.tag === "p" && classes(node).includes("api-label"))
      out.push(inline([node], page));
    else if (node.tag === "p") {
      const text = inline(node.children, page).trim();
      if (text) out.push(text);
    } else if (node.tag === "ul" || node.tag === "ol") out.push(listBlock(node, page, ""));
    else if (node.tag === "pre") out.push(fence(node));
    else if (node.tag === "table") out.push(...tableBlock(node, page));
    else if (node.tag === "figure") out.push(...figureBlock(node, page));
    else if (node.tag === "details") {
      const summary = node.children.find((c) => c.tag === "summary");
      if (summary) out.push(`**${inline(summary.children, page).trim()}**`);
      out.push(
        ...blocks(
          node.children.filter((c) => c !== summary),
          page,
        ),
      );
    } else out.push(...blocks(node.children, page));
  }
  flush();
  return out;
}

/** Markdown for a generated site page (its <main>, when it has one). */
export function htmlToMarkdown(html, page) {
  const main = /<main[^>]*>([\s\S]*)<\/main>/.exec(html);
  const tree = parse(main ? main[1] : html);
  anchors = collectAnchors(tree);
  try {
    return `${blocks(tree.children, page).join("\n\n")}\n`;
  } finally {
    anchors = new Map();
  }
}

// ── Markdown from the repository ───────────────────────────────────────────

const ROOT_PAGES = { "STABILITY.md": "stability.md", "CONTRIBUTING.md": "contributing.md" };

const normalize = (parts) =>
  parts.reduce(
    (acc, p) => (p === ".." ? acc.slice(0, -1) : p === "." || p === "" ? acc : [...acc, p]),
    [],
  );

/** Where a relative link in a repo file at `repoDir` should point from `page`. */
function repoLink(href, repoDir, page) {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#")) return href;
  const [pathPart] = href.split("#");
  const target = normalize([...repoDir.split("/"), ...pathPart.split("/")]).join("/");
  const pkg = /^packages\/([a-z-]+)$/.exec(target);
  const inBook = ROOT_PAGES[target] ?? (pkg ? `packages/${pkg[1]}.md` : undefined);
  if (inBook) return relativeLink(page, inBook);
  return `${REPO_BLOB}/${target}`;
}

const BADGE = /^\s*\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\s*$/;

/** A Markdown file from the repo, ready for the book: badges dropped, links mapped. */
export function repoMarkdown(text, { repoDir, page }) {
  let inCode = false;
  const lines = [];
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    if (inCode || /^\s*```/.test(line)) {
      lines.push(line);
      continue;
    }
    if (BADGE.test(line)) continue;
    lines.push(
      line.replace(/\]\(([^)\s]+)\)/g, (_, href) => `](${repoLink(href, repoDir, page)})`),
    );
  }
  return `${lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd()}\n`;
}

// ── The book ───────────────────────────────────────────────────────────────

const size = (gz) => (gz ? `${(gz / 1024).toFixed(1)} KB` : "0 bytes");

function overview({ packages, stats, versions }) {
  const rows = packages.map(
    (p) =>
      `| [\`@betterjs-dev/${p.id}\`](packages/${p.id}.md) | ${versions[p.id] ?? ""} | ${p.what} | ${p.deps.length ? p.deps.join(", ") : "nothing"} | ${p.exports} | ${p.tests} | ${size(p.gz)} |`,
  );
  return (
    [
      "# BetterJS",
      "BetterJS is a set of small TypeScript packages for everyday JavaScript and TypeScript work, built on one idea: a function that can fail should say so in its type. Anything that can fail returns the same `Result`, so validation, retries, timeouts, date parsing, HTTP calls and route handlers all chain the same way, without try/catch.",
      `> BetterJS is a separate open-source project, not part of Cybercore. Its own site has the full API reference and a playground: [betterjs.pages.dev](${SITE_URL}). The source is on [GitHub](https://github.com/cybercoretech/BetterJS).`,
      "## The packages",
      `${stats.packages} packages, ${stats.tests} tests, ${stats.gzipKB} KB minified and gzipped for all of them, and no runtime dependencies. Each one installs on its own.`,
      [
        "| Package | Version | What it does | Depends on | Exports | Tests | Size (min + gzip) |",
        "| --- | --- | --- | --- | --- | --- | --- |",
        ...rows,
      ].join("\n"),
      "## Where to start",
      [
        "- [Getting started](getting-started.md): install a package and handle your first `Result`.",
        "- [Core concepts](concepts.md): why a `Result` beats `throw`, with a real example.",
        "- [Packages](packages/index.md): what each of them does.",
        "- [Recipes](recipes/index.md): tested answers to everyday jobs.",
        "- [Migration guides](migrate/index.md): from try/catch, and from zod.",
        "- [Choosing BetterJS](choosing.md): when to use it, and when another library fits better.",
        `- [Playground](${SITE_URL}/play/): run it in your browser, nothing to install.`,
        `- [API reference](${SITE_URL}/docs/api/): every export, with its types.`,
      ].join("\n"),
    ].join("\n\n") + "\n"
  );
}

function gettingStarted(quickStart) {
  return (
    [
      "# Getting started",
      repoMarkdown(quickStart, { repoDir: "", page: "getting-started.md" }).trimEnd(),
      "## Next",
      [
        "- [Core concepts](concepts.md): the two tracks, and why every package returns a `Result`.",
        "- The package pages, starting with [result](packages/result.md).",
        "- [Recipes](recipes/index.md) for everyday jobs.",
      ].join("\n"),
    ].join("\n\n") + "\n"
  );
}

/** A converted site page; with `title`, that becomes its heading and the
 * site's headline goes under it. */
function sitePage(sitePages, sitePath, page, title) {
  const html = sitePages[sitePath];
  if (typeof html !== "string") throw new Error(`the book needs the site page ${sitePath}`);
  const md = htmlToMarkdown(html, page);
  if (!title) return md;
  return md.replace(/^# (.+)\n/, (_, headline) => `# ${title}\n\n*${headline.trim()}*\n`);
}

function packagesPage(packages) {
  return `# Packages\n\nEach package installs on its own.\n\n${packages
    .map((p) => `- [@betterjs-dev/${p.id}](${p.id}.md): ${p.what}`)
    .join("\n")}\n`;
}

/**
 * Every page of the handbook, in book order, by path under its folder in the
 * master docs.
 */
export function buildBook({
  packages,
  stats,
  versions,
  quickStart,
  readmes,
  stability,
  contributing,
  sitePages,
  recipes,
  guides,
}) {
  const book = new Map();
  book.set("index.md", overview({ packages, stats, versions }));
  book.set("getting-started.md", gettingStarted(quickStart));
  book.set("concepts.md", sitePage(sitePages, "/blog/safe-path/", "concepts.md", "Core concepts"));
  book.set("packages/index.md", packagesPage(packages));
  for (const p of packages) {
    const page = `packages/${p.id}.md`;
    const readme = readmes[p.id];
    if (typeof readme !== "string") throw new Error(`packages/${p.id}/README.md is missing`);
    book.set(
      page,
      `${repoMarkdown(readme, { repoDir: `packages/${p.id}`, page }).trimEnd()}\n\n---\n\nEvery export, with its types and examples: [API reference for ${p.id}](${SITE_URL}/docs/api/${p.id}/).\n`,
    );
  }
  book.set(
    "recipes/index.md",
    sitePage(sitePages, "/docs/recipes/", "recipes/index.md", "Recipes"),
  );
  for (const slug of recipes)
    book.set(
      `recipes/${slug}.md`,
      sitePage(sitePages, `/docs/recipes/${slug}/`, `recipes/${slug}.md`),
    );
  book.set(
    "migrate/index.md",
    sitePage(sitePages, "/docs/migrate/", "migrate/index.md", "Migration guides"),
  );
  for (const slug of guides)
    book.set(
      `migrate/${slug}.md`,
      sitePage(sitePages, `/docs/migrate/${slug}/`, `migrate/${slug}.md`),
    );
  book.set(
    "choosing.md",
    sitePage(sitePages, "/docs/compare/", "choosing.md", "Choosing BetterJS"),
  );
  book.set("stability.md", repoMarkdown(stability, { repoDir: "", page: "stability.md" }));
  book.set("contributing.md", repoMarkdown(contributing, { repoDir: "", page: "contributing.md" }));
  return book;
}

/** Relative links (outside code) of a Markdown page. */
function links(text) {
  const out = [];
  let inCode = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    for (const [, href] of line.replace(/`[^`]*`/g, "").matchAll(/\]\(([^)\s]+)\)/g))
      out.push(href);
  }
  return out;
}

/** Links between book pages that point at a page the book doesn't have. */
export function bookLinkProblems(pages) {
  const problems = [];
  for (const [page, text] of pages) {
    for (const href of links(text)) {
      if (/^[a-z]+:/i.test(href) || href.startsWith("#")) continue;
      const target = normalize([
        ...page.split("/").slice(0, -1),
        ...href.split("#")[0].split("/"),
      ]).join("/");
      if (!pages.has(target)) problems.push(`${page} links to ${target}, which is not in the book`);
    }
  }
  return problems;
}

const titleOf = (text) => (/^# (.+)$/m.exec(text)?.[1] ?? "Untitled").replace(/`/g, "").trim();

/** The book's entries for the master docs' SUMMARY.md, under `base`. */
export function renderSummary(pages, base) {
  const folders = new Set(
    [...pages.keys()].filter((p) => p.endsWith("/index.md")).map((p) => p.split("/")[0]),
  );
  const lines = [];
  for (const [page, text] of pages) {
    const parts = page.split("/");
    let depth = 0;
    if (page !== "index.md")
      depth = parts.length > 1 && folders.has(parts[0]) && parts[1] !== "index.md" ? 2 : 1;
    lines.push(`${"  ".repeat(depth)}- [${titleOf(text)}](${base}/${page})`);
  }
  return `${lines.join("\n")}\n`;
}

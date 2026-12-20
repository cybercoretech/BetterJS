// HTML templates for the API reference: one page per package plus an index.
// Pages share the landing page's header, theme chooser, contact band and
// footer, and are written as static files so the site keeps no build step.

import { LINES, PACKAGES, glyph } from "../../../site/js/packages.js";
import { highlight } from "../../../site/js/highlight.js";
import { blockTags, renderParts, summaryText } from "./comment.js";
import { API_BASE } from "./model.js";
import {
  htmlFormat,
  renderMember,
  renderSignature,
  renderType,
  renderTypeParameters,
  text,
} from "./types.js";

const ORIGIN = "https://betterjs.pages.dev";
const REPO = "https://github.com/cybercoretech/BetterJS";
const NPM_ORG = "https://www.npmjs.com/org/betterjs-dev";

const KIND_LABEL = {
  4: "namespace",
  32: "variable",
  64: "function",
  128: "class",
  256: "interface",
  2097152: "type",
};

export const escText = (s) =>
  String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
export const escAttr = (s) => escText(s).replaceAll('"', "&quot;");

const PKG = Object.fromEntries(PACKAGES.map((p) => [p.id, p]));
const LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));
const lineOf = (id) => LINE[PKG[id]?.line] ?? LINE.solo;

const NEW_TAB = '<span class="sr"> (opens in a new tab)</span>';
export const external = (href, label, cls = "") =>
  `<a${cls ? ` class="${cls}"` : ""} href="${escAttr(href)}" target="_blank" rel="noopener">${label} ↗${NEW_TAB}</a>`;

// ── shared chrome ──────────────────────────────────────────────────────────

const MOBILE_FIRST = `<style id="cc-mobile-first">
      @media (max-width: 1279px) {
        .nav { display: none; }
        .burger { display: inline-flex; }
        .bar { gap: 14px; }
      }
      @media (max-width: 1024px) {
        .api { grid-template-columns: minmax(0, 1fr); }
        .api-side { position: static; max-height: none; border-right: 0; border-bottom: 1px solid var(--line); padding: 18px var(--pad); }
        .api-pkgs ul { display: flex; flex-wrap: wrap; gap: 6px; }
        .api-pkgs a { border: 1px solid var(--line); padding: 6px 10px; min-height: 32px; }
      }
      @media (max-width: 760px) {
        .plate { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .plate > div:nth-child(3) { border-left: 0; }
        .plate > div:nth-child(n + 3) { border-top: 1px solid var(--line); }
        .api-entry-h { flex-wrap: wrap; }
        .api-src { margin-left: 0; width: 100%; }
        .api-index { grid-template-columns: minmax(0, 1fr); }
      }
      @media (max-width: 420px) {
        .mark span { font-size: 17px; }
        .md { font-size: 11px; }
        .bar { gap: 10px; padding-left: 12px; padding-right: 12px; }
      }
      @media (pointer: coarse) {
        .footer a, .api-src, .api-links a, .api-chips a, .api-onpage a { min-height: 24px; display: inline-flex; align-items: center; }
      }
    </style>`;

export function head({ title, description, path, image, imageAlt, type = "website" }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escText(title)}</title>
    <meta name="description" content="${escAttr(description)}" />
    <meta name="theme-color" content="#0a0c10" />
    <meta name="color-scheme" content="dark" />
    <link rel="canonical" href="${ORIGIN}${path}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:site_name" content="BetterJS" />
    <meta property="og:title" content="${escAttr(title)}" />
    <meta property="og:description" content="${escAttr(description)}" />
    <meta property="og:url" content="${ORIGIN}${path}" />
    <meta property="og:image" content="${ORIGIN}${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escAttr(imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/jetbrains-mono-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="https://cybercoretech.github.io/kit/chooser.css" />
    <link rel="stylesheet" href="/css/site.css" />
    <link rel="stylesheet" href="/css/docs.css" />
    <script>
      window.SITE = { siteLabel: "BETTERJS · SIGNAL YARD" };
    </script>
    ${MOBILE_FIRST}
  </head>`;
}

const NAV_LINKS = [
  ["/#map", "Line map"],
  ["/#start", "Quick start"],
  [API_BASE, "API"],
  ["/docs/recipes/", "Recipes"],
  ["/docs/compare/", "Compare"],
  ["/play/", "Playground"],
];

function navLinks(current) {
  return (
    NAV_LINKS.map(
      ([href, label]) =>
        `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`,
    ).join("\n        ") +
    `\n        ${external(REPO, "GitHub")}\n        ${external(NPM_ORG, "npm")}`
  );
}

/** Skip link, header bar and drawer; `current` is the nav link to mark. */
export function bodyStart(current = API_BASE) {
  return `
  <body>
    <a class="skip" href="#main">Skip to content</a>

    <header class="bar">
      <a class="mark" href="/" aria-label="BetterJS home">
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path class="m-in" d="M2 16H11" />
          <path class="m-ok" d="M11 16L17 8H30" />
          <path class="m-err" d="M11 16L17 24H30" />
          <circle cx="3.5" cy="16" r="3.5" />
        </svg>
        <span>BetterJS</span>
      </a>
      <nav class="nav" aria-label="Primary">
        ${navLinks(current)}
      </nav>
      <span class="spacer"></span>
      ${external("https://cybercoretech.github.io/cybercore/docs.html", "MASTER DOCS", "md").replace("<a ", "<a data-cybercore-master-docs ")}
      <cybercore-theme-chooser compact match=".nav a"></cybercore-theme-chooser>
      <button class="burger" type="button" aria-expanded="false" aria-controls="drawer" aria-label="Open menu">
        <span></span><span></span><span></span>
      </button>
    </header>

    <nav class="drawer" id="drawer" aria-label="Site" hidden>
      ${navLinks(current)}
    </nav>
`;
}

export const BODY_END = `
    <section class="cc-contact-band" aria-label="Contact Cybercore Tech">
      <cybercore-contact repo="BetterJS"><a href="mailto:dev@cybercoretech.net">dev@cybercoretech.net</a></cybercore-contact>
    </section>
    <footer class="footer">
      <span>Copyright (c) 2026 Cybercore Tech · MIT licence</span>
      ${external(REPO, "source")}
      ${external(NPM_ORG, "npm")}
    </footer>

    <script type="module" src="https://cybercoretech.github.io/kit/chooser.js"></script>
    <script type="module" src="https://cybercoretech.github.io/kit/contact.js"></script>
    <script type="module" src="/js/docs.js"></script>
  </body>
</html>
`;

// ── entries ────────────────────────────────────────────────────────────────

function renderers(model) {
  const f = htmlFormat(model.href);
  const ctx = { link: model.href, highlight };
  const doc = (comment) => (comment ? renderParts(comment.summary, ctx) : "");

  function extras(comment) {
    const tags = blockTags(comment);
    let out = "";
    const throws = tags.get("@throws");
    if (throws) {
      out += `<div class="api-throws"><p class="api-label">throws</p>${throws.map((c) => renderParts(c, ctx)).join("")}</div>`;
    }
    for (const example of tags.get("@example") ?? []) out += renderParts(example, ctx);
    return out;
  }

  function signatureBlock(sig) {
    const wrap = renderSignature(sig, text).length > 64;
    return `<pre class="api-sig"><code>${renderSignature(sig, f, { wrap })}</code></pre>`;
  }

  function header(anchor, name, kind, sources) {
    const source = sources?.[0];
    return `<header class="api-entry-h"><h3><a href="#${escAttr(anchor)}">${escText(name)}</a></h3><span class="api-kind">${kind}</span>${
      source?.url
        ? external(
            source.url,
            `${escText(source.fileName.split("/").pop())}:${source.line}`,
            "api-src",
          )
        : ""
    }</header>`;
  }

  function memberList(parent, members) {
    if (!members.length) return "";
    const rows = members.map((m) => {
      const sigs = m.signatures ?? [];
      const code = sigs.length
        ? sigs
            .map((s) => renderSignature({ ...s, name: m.kind === 512 ? s.name : m.name }, f))
            .join("\n")
        : renderMember(m, f);
      const comment = m.comment ?? sigs[0]?.comment;
      return `<div class="api-member" id="${escAttr(`${parent}.${m.name}`)}"><dt><pre><code>${code}</code></pre></dt><dd>${doc(comment)}${extras(comment)}</dd></div>`;
    });
    return `<dl class="api-members">${rows.join("")}</dl>`;
  }

  function declarationLine(r) {
    const kw = (s) => f.kw(s) + f.p(" ");
    const name = f.type(r.name) + renderTypeParameters(r.typeParameters, f);
    const ext = r.extendedTypes?.length
      ? f.p(" ") +
        f.kw("extends") +
        f.p(" ") +
        r.extendedTypes.map((t) => renderType(t, f)).join(f.p(", "))
      : "";
    switch (r.kind) {
      case 128:
        return kw("class") + name + ext;
      case 256:
        return kw("interface") + name + ext;
      case 2097152:
        return kw("type") + name + f.p(" = ") + renderType(r.type, f);
      case 32:
        return kw(r.flags?.isConst ? "const" : "let") + f.p(`${r.name}: `) + renderType(r.type, f);
      default:
        return kw(KIND_LABEL[r.kind] ?? "export") + name;
    }
  }

  function namespaceBlock(entry) {
    const ns = entry.namespace;
    if (!ns) return "";
    const rows = (ns.children ?? []).map((c) => {
      const code = declarationLine(c);
      const members = c.children?.length
        ? `<pre class="api-ns-body"><code>${c.children.map((m) => "  " + renderMember(m, f)).join(f.p(";\n"))}</code></pre>`
        : "";
      return `<div class="api-member" id="${escAttr(`${entry.anchor}.${c.name}`)}"><dt><pre><code>${code}</code></pre>${members}</dt><dd>${doc(c.comment)}</dd></div>`;
    });
    return `<div class="api-ns"><p class="api-label">${f.kw("namespace")} ${escText(ns.name)}</p>${doc(ns.comment)}<dl class="api-members">${rows.join("")}</dl></div>`;
  }

  function entryHtml(entry) {
    const r = entry.reflection;
    const kind = KIND_LABEL[r.kind] ?? "export";
    const body = r.signatures?.length
      ? // functions: each overload with its own comment
        r.signatures.map((s) => signatureBlock(s) + doc(s.comment) + extras(s.comment)).join("")
      : `<pre class="api-sig"><code>${declarationLine(r)}</code></pre>` +
        doc(r.comment) +
        extras(r.comment) +
        memberList(entry.anchor, entry.members ?? []) +
        namespaceBlock(entry);
    return `<article class="api-entry" id="${escAttr(entry.anchor)}">${header(entry.anchor, entry.name, kind, r.sources)}<div class="api-doc">${body}</div></article>`;
  }

  return { entryHtml };
}

// ── pages ──────────────────────────────────────────────────────────────────

function packageNav(model, current) {
  const items = model.packages.map((p) => {
    const here = p.id === current;
    return `<li style="--c: var(--${lineOf(p.id).color})"><a href="${API_BASE}${p.id}/"${here ? ' aria-current="page"' : ""}><i aria-hidden="true"></i>${p.id}</a></li>`;
  });
  return `<nav class="api-pkgs" aria-label="Packages"><p class="kick">// packages</p><ul>${items.join("")}</ul></nav>`;
}

function onThisPage(pkg) {
  const groups = pkg.groups.map(
    (g) =>
      `<li><p class="api-label">${g.title.toLowerCase()}</p><ul>${g.entries
        .map((e) => `<li><a href="#${escAttr(e.anchor)}">${escText(e.name)}</a></li>`)
        .join("")}</ul></li>`,
  );
  return `<details class="api-onpage"><summary>On this page <span>${pkg.exportCount}</span></summary><ul>${groups.join("")}</ul></details>`;
}

/** The page for one package. */
export function renderPackagePage(model, pkg) {
  const meta = PKG[pkg.id] ?? {};
  const line = lineOf(pkg.id);
  const { entryHtml } = renderers(model);
  const npm = `https://www.npmjs.com/package/${pkg.name}`;
  const path = `${API_BASE}${pkg.id}/`;
  const plate = meta.tests
    ? `<dl class="plate">
          <div><dt>exports</dt><dd>${pkg.exportCount}</dd></div>
          <div><dt>tests</dt><dd>${meta.tests}</dd></div>
          <div><dt>gzip</dt><dd>${(meta.gz / 1024).toFixed(1)}<small>KB</small></dd></div>
          <div><dt>depends on</dt><dd>${meta.deps.length ? meta.deps.join(", ") : "nothing"}</dd></div>
        </dl>`
    : "";

  const groups = pkg.groups
    .map((g) => {
      const id = `g-${g.title.toLowerCase().replace(/\s+/g, "-")}`;
      return `<section class="api-group" aria-labelledby="${id}">
          <h2 class="api-gh" id="${id}">${g.title} <span>${g.entries.length}</span></h2>
          ${g.entries.map(entryHtml).join("\n          ")}
        </section>`;
    })
    .join("\n        ");

  return (
    head({
      title: `${pkg.name} API · BetterJS`,
      description: `API reference for ${pkg.name}${pkg.version ? ` ${pkg.version}` : ""}: ${meta.blurb ?? "every export, with signatures and examples."}`,
      path,
      image: `/assets/cards/${pkg.id}.png`,
      imageAlt: `${pkg.name}: ${meta.what ?? "API reference"}`,
    }) +
    bodyStart() +
    `
    <main id="main" class="api">
      <aside class="api-side" aria-label="API navigation">
        ${packageNav(model, pkg.id)}
        ${onThisPage(pkg)}
      </aside>
      <article class="api-main" style="--c: var(--${line.color})">
        <header class="api-head">
          <p class="kick">// api · ${line.name.toLowerCase()}</p>
          <div class="api-title">
            <span class="ring">${glyph(pkg.id, { size: 30, stroke: 1.8 })}</span>
            <div><h1 class="api-h">${pkg.id}</h1><p class="api-pkg">${pkg.name}${pkg.version ? ` · ${pkg.version}` : ""}</p></div>
          </div>
          ${meta.blurb ? `<p class="sub">${escText(meta.blurb)}</p>` : ""}
          ${plate}
          <figure class="code-card"><figcaption><span>terminal</span><button class="copy" type="button" data-copy="pnpm add ${pkg.name}">copy<span class="sr"> install command</span></button></figcaption><pre><code>${highlight(`pnpm add ${pkg.name}`, "sh")}</code></pre></figure>
          <p class="api-links">${external(`${REPO}/tree/main/packages/${pkg.id}#readme`, "README")} ${external(npm, "npm")} ${external(`${REPO}/tree/main/packages/${pkg.id}/src`, "source")}</p>
        </header>
        ${groups}
      </article>
    </main>
` +
    BODY_END
  );
}

/** The API index: every package by line, with links to every export. */
export function renderIndexPage(model) {
  const byLine = LINES.map((line) => {
    // same order as the stations on the landing page's line map
    const pkgs = line.stops.map((id) => model.packages.find((p) => p.id === id)).filter(Boolean);
    if (!pkgs.length) return "";
    const cards = pkgs.map((p) => {
      const meta = PKG[p.id] ?? {};
      const chips = p.groups
        .flatMap((g) => g.entries)
        .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }))
        .map(
          (e) =>
            `<li><a href="${API_BASE}${p.id}/#${escAttr(e.anchor)}">${escText(e.name)}</a></li>`,
        )
        .join("");
      return `<section class="api-card" data-pkg="${p.id}" aria-labelledby="c-${p.id}">
            <a href="${API_BASE}${p.id}/"><span class="ring">${glyph(p.id, { size: 24, stroke: 1.8 })}</span><span><b id="c-${p.id}">${p.id}</b><small>${escText(meta.what ?? "")}</small></span></a>
            <p class="api-meta">${p.name}${p.version ? ` · ${p.version}` : ""} · ${p.exportCount} exports</p>
            <ul class="api-chips">${chips}</ul>
          </section>`;
    });
    return `<div class="api-line" style="--c: var(--${line.color})">
          <p class="line-name">${line.name}</p>
          <div class="api-index">${cards.join("\n          ")}</div>
        </div>`;
  }).join("\n        ");

  const total = model.packages.reduce((n, p) => n + p.exportCount, 0);
  return (
    head({
      title: "API reference · BetterJS",
      description: `Every export of the ${model.packages.length} BetterJS packages, with signatures and examples, generated from the source.`,
      path: API_BASE,
      image: "/assets/cards/social.png",
      imageAlt: "BetterJS: a rail switch splits one track into an ok track and an err track",
    }) +
    bodyStart() +
    `
    <main id="main" class="section api-home">
      <p class="kick">// api reference</p>
      <h1 class="api-h">Every export. Every line.</h1>
      <p class="sub">${total} exports across ${model.packages.length} packages, generated from the source comments, so the reference always matches the code you install.</p>
      <div class="api-filter">
        <label for="api-q">filter exports</label>
        <input id="api-q" type="search" placeholder="retry, Result, safeParse…" autocomplete="off" spellcheck="false" />
        <span id="api-count" aria-live="polite"></span>
      </div>
      ${byLine}
    </main>
` +
    BODY_END
  );
}

/** Internal /docs/ and /play/ links whose page or anchor does not exist: "from → href". */
export function checkLinks(pages) {
  const ids = new Map(
    [...pages].map(([path, html]) => [
      path,
      new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])),
    ]),
  );
  const broken = [];
  for (const [from, html] of pages) {
    for (const [, href] of html.matchAll(
      /href="(\/(?:docs\/(?:api|recipes|compare|migrate)|play|blog)\/[^"]*)"/g,
    )) {
      const [path, anchor] = href.split("#");
      const target = path === "" ? from : path;
      if (!ids.has(target) || (anchor && !ids.get(target).has(anchor)))
        broken.push(`${from} → ${href}`);
    }
  }
  return broken;
}

/** Plain-text summary used in tests and the CLI report. */
export const firstSentence = summaryText;

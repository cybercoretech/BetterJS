import { describe, expect, it } from "vitest";
import {
  bookLinkProblems,
  buildBook,
  htmlToMarkdown,
  relativeLink,
  renderSummary,
  repoMarkdown,
  siteLink,
} from "./book.js";

describe("siteLink", () => {
  it("points site pages that are in the book at their book page, relative to the page", () => {
    expect(siteLink("/docs/recipes/call-api/", "recipes/fetch-retry.md")).toBe("call-api.md");
    expect(siteLink("/docs/recipes/", "concepts.md")).toBe("recipes/index.md");
    expect(siteLink("/docs/compare/", "recipes/dates.md")).toBe("../choosing.md");
    expect(siteLink("/docs/migrate/zod/", "index.md")).toBe("migrate/zod.md");
    expect(siteLink("/blog/safe-path/", "migrate/zod.md")).toBe("../concepts.md");
  });

  it("drops the site's anchors inside the book, whose headings get their own ids", () => {
    expect(siteLink("/docs/migrate/zod/#errors", "index.md")).toBe("migrate/zod.md");
  });

  it("sends everything else to betterjs.pages.dev, anchors kept", () => {
    expect(siteLink("/docs/api/http/#get", "index.md")).toBe(
      "https://betterjs.pages.dev/docs/api/http/#get",
    );
    expect(siteLink("/play/", "index.md")).toBe("https://betterjs.pages.dev/play/");
    expect(siteLink("https://zod.dev/api", "index.md")).toBe("https://zod.dev/api");
  });
});

describe("relativeLink", () => {
  it("walks up and down between folders", () => {
    expect(relativeLink("packages/http.md", "recipes/call-api.md")).toBe("../recipes/call-api.md");
    expect(relativeLink("index.md", "packages/http.md")).toBe("packages/http.md");
    expect(relativeLink("packages/http.md", "packages/result.md")).toBe("result.md");
  });
});

describe("htmlToMarkdown", () => {
  const md = (html, page = "concepts.md") => htmlToMarkdown(html, page);

  it("turns headings, paragraphs and inline code into Markdown", () => {
    expect(
      md(
        "<h1>Title</h1><h2 id='x'>The <code>throw</code> problem</h2><p>Use <code>ok</code> &amp; <code>err</code>.</p>",
      ),
    ).toBe("# Title\n\n## The `throw` problem\n\nUse `ok` & `err`.\n");
  });

  it("maps links with siteLink and keeps their text", () => {
    expect(
      md(
        '<p>See <a href="/docs/compare/">the comparison</a> and <a href="https://zod.dev" target="_blank" rel="noopener">zod<span class="sr"> (opens in a new tab)</span></a>.</p>',
      ),
    ).toBe("See [the comparison](choosing.md) and [zod](https://zod.dev).\n");
  });

  it("writes lists, nested ones indented", () => {
    expect(md("<ul><li>One</li><li>Two<ol><li>a</li><li>b</li></ol></li></ul>")).toBe(
      "- One\n- Two\n  1. a\n  2. b\n",
    );
  });

  it("turns a code card into its file name and a fenced block of plain code", () => {
    const card =
      '<figure class="code-card"><figcaption><span>port.ts</span><button class="copy" data-copy="x">copy<span class="sr"> code</span></button></figcaption><pre><code><span class="tk-k">const</span> a = b &lt; c &amp;&amp; d;</code></pre></figure>';
    expect(md(card)).toBe("`port.ts`\n\n```ts\nconst a = b < c && d;\n```\n");
  });

  it("keeps a code card's note", () => {
    const card =
      '<figure class="code-card cmp-code"><figcaption><span>loadUser.ts</span><span class="cmp-note">tested · <a href="https://github.com/x">source</a></span></figcaption><pre><code>x()</code></pre></figure>';
    expect(md(card)).toBe(
      "`loadUser.ts` · tested · [source](https://github.com/x)\n\n```ts\nx()\n```\n",
    );
  });

  it("writes tables as GFM tables, escaping pipes", () => {
    expect(
      md(
        "<table><thead><tr><th>zod</th><th>BetterJS</th></tr></thead><tbody><tr><td><code>a | b</code></td><td>union</td></tr></tbody></table>",
      ),
    ).toBe("| zod | BetterJS |\n| --- | --- |\n| `a \\| b` | union |\n");
  });

  it("drops page furniture: navigation, buttons, screen-reader text, kickers and drawings", () => {
    expect(
      md(
        '<p class="kick">// blog · 21 December</p><nav><a href="/x/">next</a></nav><p>Body</p><figure class="post-tracks"><svg><title>t</title><text>ok</text></svg><figcaption>Two tracks.</figcaption></figure>',
      ),
    ).toBe("Body\n\n*Two tracks.*\n");
  });

  it("writes details as a bold summary followed by its content", () => {
    expect(md("<details><summary>The test</summary><p>It passes.</p></details>")).toBe(
      "**The test**\n\nIt passes.\n",
    );
  });

  it("points links within the page at the heading mdBook will give an id", () => {
    expect(
      md(
        '<p><a href="#result">results</a> <a href="#gone">gone</a></p><section id="result"><h2>Parse a port, then <code>describe</code> it!</h2></section>',
      ),
    ).toBe(
      "[results](#parse-a-port-then-describe-it) [gone](#gone)\n\n## Parse a port, then `describe` it!\n",
    );
  });

  it("puts small print in brackets and labels in bold", () => {
    expect(
      md(
        '<details><summary>The test <small>a.test.ts</small></summary></details><div><span class="api-label">uses</span><ul><li>x</li></ul></div>',
      ),
    ).toBe("**The test (a.test.ts)**\n\n**Uses:**\n\n- x\n");
  });

  it("writes a label paragraph as a bold label, as the recipe pages have it", () => {
    expect(md('<p class="api-label">uses</p><ul><li>x</li></ul>')).toBe("**Uses:**\n\n- x\n");
  });

  it("writes bold text", () => {
    expect(md("<p><b>Pick zod</b> when you need more checks.</p>")).toBe(
      "**Pick zod** when you need more checks.\n",
    );
  });
});

describe("repoMarkdown", () => {
  it("drops badge lines and maps repo links into the book or onto GitHub", () => {
    const readme = [
      "# @betterjs-dev/http",
      "",
      "[![npm](https://img.shields.io/npm/v/x)](https://www.npmjs.com/package/x)",
      "[![size](https://img.shields.io/y)](https://bundlejs.com/?q=x)",
      "",
      "See [STABILITY.md](./STABILITY.md), [the result package](../result) and [the licence](./LICENSE).",
      "",
    ].join("\n");
    expect(repoMarkdown(readme, { repoDir: "packages/http", page: "packages/http.md" })).toBe(
      [
        "# @betterjs-dev/http",
        "",
        "See [STABILITY.md](https://github.com/cybercoretech/BetterJS/blob/main/packages/http/STABILITY.md), [the result package](result.md) and [the licence](https://github.com/cybercoretech/BetterJS/blob/main/packages/http/LICENSE).",
        "",
      ].join("\n"),
    );
  });

  it("maps the root's STABILITY.md and CONTRIBUTING.md to their book pages", () => {
    expect(
      repoMarkdown("[a](./STABILITY.md) [b](./CONTRIBUTING.md#x) [c](./ROADMAP.md)", {
        repoDir: "",
        page: "contributing.md",
      }),
    ).toBe(
      "[a](stability.md) [b](contributing.md) [c](https://github.com/cybercoretech/BetterJS/blob/main/ROADMAP.md)\n",
    );
  });

  it("leaves links inside code blocks alone", () => {
    const text = "```md\n[x](./STABILITY.md)\n```\n";
    expect(repoMarkdown(text, { repoDir: "", page: "index.md" })).toBe(text);
  });
});

const PACKAGES = [
  { id: "result", what: "ok / err", line: "result", deps: [], exports: 17, tests: 23, gz: 367 },
  {
    id: "http",
    what: "fetch client",
    line: "result",
    deps: ["result"],
    exports: 17,
    tests: 68,
    gz: 2865,
  },
];
const LINES = [{ id: "result", name: "Result line" }];
const SITE = {
  "/blog/safe-path/":
    "<main><h1>The safe path</h1><p>Read <a href='/docs/recipes/a/'>A</a>.</p></main>",
  "/docs/recipes/":
    "<main><h1>Recipes</h1><ol><li><a href='/docs/recipes/a/'>A</a></li></ol></main>",
  "/docs/recipes/a/":
    "<main><h1>Recipe A</h1><p>Uses <a href='/docs/api/http/'>http</a>.</p></main>",
  "/docs/migrate/": "<main><h1>Migrate</h1></main>",
  "/docs/migrate/zod/": "<main><h1>From zod</h1></main>",
  "/docs/compare/": "<main><h1>Compare</h1></main>",
};
const inputs = {
  packages: PACKAGES,
  lines: LINES,
  stats: { packages: 2, tests: 91, gzipKB: "3.2" },
  versions: { result: "0.2.0", http: "0.3.1" },
  quickStart: "Install it:\n\n```sh\npnpm add @betterjs-dev/result\n```\n",
  readmes: {
    result: "# @betterjs-dev/result\n\nok and err.\n",
    http: "# @betterjs-dev/http\n\nfetch.\n",
  },
  stability: "# Stability\n\n0.x rules.\n",
  contributing: "# Contributing\n\nSee [STABILITY.md](./STABILITY.md).\n",
  sitePages: SITE,
  recipes: ["a"],
  guides: ["zod"],
};

describe("buildBook", () => {
  const book = buildBook(inputs);

  it("makes every page, in book order", () => {
    expect([...book.keys()]).toEqual([
      "index.md",
      "getting-started.md",
      "concepts.md",
      "packages/index.md",
      "packages/result.md",
      "packages/http.md",
      "recipes/index.md",
      "recipes/a.md",
      "migrate/index.md",
      "migrate/zod.md",
      "choosing.md",
      "stability.md",
      "contributing.md",
    ]);
  });

  it("opens with what BetterJS is, that it isn't part of Cybercore, and every package", () => {
    const index = book.get("index.md");
    expect(index).toContain("# BetterJS");
    expect(index).toContain("not part of Cybercore");
    expect(index).toContain(
      "| [`@betterjs-dev/http`](packages/http.md) | 0.3.1 | fetch client | result | 17 | 68 | 2.8 KB |",
    );
    expect(index).toContain("2 packages, 91 tests, 3.2 KB");
  });

  it("ends each package page with its API reference", () => {
    expect(book.get("packages/http.md")).toBe(
      "# @betterjs-dev/http\n\nfetch.\n\n---\n\nEvery export, with its types and examples: [API reference for http](https://betterjs.pages.dev/docs/api/http/).\n",
    );
  });

  it("gives converted section pages a plain title, keeping the site's headline under it", () => {
    expect(book.get("concepts.md")).toBe(
      "# Core concepts\n\n*The safe path*\n\nRead [A](recipes/a.md).\n",
    );
    expect(book.get("recipes/index.md")).toMatch(/^# Recipes\n\n\*Recipes\*\n/);
    expect(book.get("migrate/index.md")).toMatch(/^# Migration guides\n/);
    expect(book.get("choosing.md")).toMatch(/^# Choosing BetterJS\n/);
  });

  it("lists the packages on their own page", () => {
    expect(book.get("packages/index.md")).toBe(
      "# Packages\n\nEach package installs on its own.\n\n- [@betterjs-dev/result](result.md): ok / err\n- [@betterjs-dev/http](http.md): fetch client\n",
    );
  });

  it("converts site pages with links relative to where they land", () => {
    expect(book.get("recipes/a.md")).toBe(
      "# Recipe A\n\nUses [http](https://betterjs.pages.dev/docs/api/http/).\n",
    );
  });

  it("has no broken links between its pages", () => {
    expect(bookLinkProblems(book)).toEqual([]);
  });

  it("starts getting started with the README's quick start", () => {
    expect(book.get("getting-started.md")).toMatch(/^# Getting started\n\nInstall it:/);
  });
});

describe("bookLinkProblems", () => {
  it("names a link to a page the book doesn't have", () => {
    const pages = new Map([
      ["recipes/a.md", "[b](b.md) [ok](../index.md)"],
      ["index.md", "x"],
    ]);
    expect(bookLinkProblems(pages)).toEqual([
      "recipes/a.md links to recipes/b.md, which is not in the book",
    ]);
  });
});

describe("renderSummary", () => {
  it("lists every page under one part, nested by folder, under the given folder", () => {
    const pages = new Map([
      ["index.md", "# BetterJS\n"],
      ["packages/http.md", "# @betterjs-dev/http\n"],
      ["recipes/index.md", "# Recipes\n"],
      ["recipes/a.md", "# Recipe A\n"],
      ["stability.md", "# Stability\n"],
    ]);
    expect(renderSummary(pages, "other/betterjs")).toBe(
      [
        "- [BetterJS](other/betterjs/index.md)",
        "  - [@betterjs-dev/http](other/betterjs/packages/http.md)",
        "  - [Recipes](other/betterjs/recipes/index.md)",
        "    - [Recipe A](other/betterjs/recipes/a.md)",
        "  - [Stability](other/betterjs/stability.md)",
        "",
      ].join("\n"),
    );
  });
});

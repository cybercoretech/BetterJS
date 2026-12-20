import { describe, expect, it } from "vitest";
import { buildModel } from "./model.js";
import { checkLinks, renderIndexPage, renderPackagePage } from "./pages.js";

const num = { type: "intrinsic", name: "number" };
const src = (fileName, line) => [
  { fileName, line, url: `https://github.com/x/${fileName}#L${line}` },
];

const project = {
  children: [
    {
      id: 1,
      name: "@betterjs-dev/async",
      kind: 2,
      children: [
        {
          id: 10,
          name: "retry",
          kind: 64,
          sources: src("retry.ts", 40),
          signatures: [
            {
              id: 11,
              name: "retry",
              kind: 4096,
              comment: {
                summary: [
                  { kind: "text", text: "Retries " },
                  { kind: "code", text: "`fn`" },
                  { kind: "text", text: " with backoff. See " },
                  { kind: "inline-tag", tag: "@link", text: "RetryOptions", target: 20 },
                  { kind: "text", text: "." },
                ],
                blockTags: [
                  {
                    tag: "@throws",
                    content: [{ kind: "text", text: "RangeError for attempts < 1" }],
                  },
                  {
                    tag: "@example",
                    content: [{ kind: "code", text: "```ts\nawait retry(() => fetch(url));\n```" }],
                  },
                ],
              },
              parameters: [
                {
                  id: 12,
                  name: "options",
                  kind: 32768,
                  flags: { isOptional: true },
                  type: { type: "reference", target: 20, name: "RetryOptions" },
                },
              ],
              type: num,
            },
          ],
        },
        {
          id: 20,
          name: "RetryOptions",
          kind: 256,
          sources: src("retry.ts", 3),
          comment: { summary: [{ kind: "text", text: "Options for retry." }] },
          children: [
            {
              id: 21,
              name: "attempts",
              kind: 1024,
              flags: { isOptional: true },
              comment: { summary: [{ kind: "text", text: "Total tries." }] },
              type: num,
            },
          ],
        },
        {
          id: 30,
          name: "TimeoutError",
          kind: 128,
          sources: src("timeout.ts", 5),
          extendedTypes: [
            { type: "reference", target: { packageName: "typescript" }, name: "Error" },
          ],
          children: [
            {
              id: 31,
              name: "constructor",
              kind: 512,
              signatures: [
                {
                  id: 32,
                  name: "TimeoutError",
                  kind: 16384,
                  parameters: [{ id: 33, name: "ms", kind: 32768, flags: {}, type: num }],
                  type: { type: "reference", target: 30, name: "TimeoutError" },
                },
              ],
            },
          ],
        },
        { id: 40, name: "Millis", kind: 2097152, sources: src("types.ts", 1), type: num },
      ],
    },
  ],
};

const model = buildModel(project, { versions: { async: "0.2.0" } });
const page = renderPackagePage(model, model.packages[0]);
const index = renderIndexPage(model);

describe("renderPackagePage", () => {
  it("is a full page with a title, canonical URL and the package card as preview", () => {
    expect(page).toMatch(/^<!doctype html>/);
    expect(page).toContain("<title>@betterjs-dev/async API · BetterJS</title>");
    expect(page).toContain(
      '<link rel="canonical" href="https://betterjs.pages.dev/docs/api/async/" />',
    );
    expect(page).toContain("https://betterjs.pages.dev/assets/cards/async.png");
  });

  it("gives every export and member a unique anchor", () => {
    const ids = [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    for (const id of ["retry", "RetryOptions", "RetryOptions.attempts", "TimeoutError", "Millis"]) {
      expect(ids).toContain(id);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("renders signatures, summaries, throws, examples and source links", () => {
    expect(page).toContain('<span class="tk-f">retry</span>');
    expect(page).toContain('<a class="tk-t" href="/docs/api/async/#RetryOptions">RetryOptions</a>');
    expect(page).toContain('<a href="/docs/api/async/#RetryOptions"><code>RetryOptions</code></a>');
    expect(page).toContain("RangeError for attempts &lt; 1");
    expect(page).toContain('<span class="tk-f">fetch</span>');
    expect(page).toContain('href="https://github.com/x/retry.ts#L40"');
    expect(page).toMatch(
      /class<\/span> <span class="tk-t">TimeoutError<\/span> <span class="tk-k">extends/,
    );
    expect(page).toMatch(
      /type<\/span> <span class="tk-t">Millis<\/span> = <span class="tk-k">number<\/span>/,
    );
  });

  it("marks the current package and the API nav link", () => {
    expect(page).toMatch(/<a href="\/docs\/api\/async\/" aria-current="page"/);
    expect(page).toMatch(/<a href="\/docs\/api\/" aria-current="page">API<\/a>/);
  });

  it("never prints undefined", () => {
    expect(page).not.toContain("undefined");
    expect(index).not.toContain("undefined");
  });
});

describe("renderIndexPage", () => {
  it("lists every package with its export count and links to each export", () => {
    expect(index).toContain('<a href="/docs/api/async/">');
    expect(index).toContain("4 exports");
    expect(index).toContain('href="/docs/api/async/#retry"');
  });
});

describe("checkLinks", () => {
  it("accepts links whose anchors exist and reports the ones that do not", () => {
    const pages = new Map([
      ["/docs/api/async/", page],
      ["/docs/api/", index],
      ["/docs/recipes/", "<p>the nav links here; the CLI renders the real page</p>"],
      ["/docs/compare/", "<p>the nav links here too</p>"],
      ["/play/", "<p>and here</p>"],
    ]);
    expect(checkLinks(pages)).toEqual([]);
    pages.set("/docs/api/broken/", '<a href="/docs/api/async/#nope">x</a>');
    expect(checkLinks(pages)).toEqual(["/docs/api/broken/ → /docs/api/async/#nope"]);
  });
});

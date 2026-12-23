import { describe, expect, it } from "vitest";
import { POST, POST_PATH, renderPost } from "./blog.js";

const files = {
  "blog/throwing.ts": "export function parsePort(text: string): number {}\n",
  "compare/result.ts": "export function parsePort(text: string): Result<number, string> {}\n",
  "blog/safe-path.ts": "export async function loadUser() {}\n",
};
const page = renderPost(files, {
  packages: 9,
  tests: 219,
  gzAll: 4752,
  gzResult: 367,
  recipes: 12,
});

describe("launch post", () => {
  it("counts the recipes instead of naming a fixed number", () => {
    expect(page).toContain('<li>Twelve tested <a href="/docs/recipes/">recipes</a>');
    const three = renderPost(files, {
      packages: 9,
      tests: 219,
      gzAll: 4752,
      gzResult: 367,
      recipes: 3,
    });
    expect(three).toContain('<li>Three tested <a href="/docs/recipes/">recipes</a>');
  });

  it("lives at /blog/safe-path/ and is marked as an article", () => {
    expect(POST_PATH).toBe("/blog/safe-path/");
    expect(page).toContain('<meta property="og:type" content="article" />');
    expect(page).toContain(
      `<link rel="canonical" href="https://betterjs.pages.dev${POST_PATH}" />`,
    );
    expect(page).toContain(`<time datetime="${POST.date}">`);
  });

  it("shows every example from a tested file", () => {
    for (const [file, code] of Object.entries(files)) {
      expect(page).toContain(file.split("/").pop());
      expect(page).toContain(code.split("(")[0].replace("export ", "").split(" ").pop());
    }
    expect(() => renderPost({}, { packages: 1, tests: 1, gzAll: 1, gzResult: 1 })).toThrow(
      /examples\/recipes\/src\/blog\/throwing\.ts/,
    );
  });

  it("quotes the real numbers", () => {
    expect(page).toContain("219 tests");
    expect(page).toContain("4.6 KB");
    expect(page).toContain("367 bytes");
  });

  it("names the package count it is given, in words and figures", () => {
    const ten = renderPost(files, { packages: 10, tests: 287, gzAll: 7286, gzResult: 367 });
    for (const text of [
      "BetterJS is ten small TypeScript packages",
      "One type, ten packages",
      "Ten separate packages",
      "all ten together are 7.1 KB",
      "10 packages, 287 tests",
    ])
      expect(ten).toContain(text);
    expect(ten).not.toMatch(/\bnine\b/i);
    expect(page).toContain("BetterJS is nine small TypeScript packages");
  });

  it("explains the example with the http client, not safeRetry", () => {
    expect(page).toContain("@betterjs-dev/http");
    expect(page).not.toContain("safeRetry");
  });

  it("links to the playground, guides, comparison and recipes", () => {
    for (const href of [
      "/play/",
      "/docs/migrate/try-catch/",
      "/docs/compare/",
      "/docs/recipes/call-api/",
    ])
      expect(page).toContain(`href="${href}"`);
  });
});

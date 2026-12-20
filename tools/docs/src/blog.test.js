import { describe, expect, it } from "vitest";
import { POST, POST_PATH, renderPost } from "./blog.js";

const files = {
  "blog/throwing.ts": "export function parsePort(text: string): number {}\n",
  "compare/result.ts": "export function parsePort(text: string): Result<number, string> {}\n",
  "blog/safe-path.ts": "export async function loadUser() {}\n",
};
const page = renderPost(files, { tests: 219, gzAll: 4752, gzResult: 367 });

describe("launch post", () => {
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
    expect(() => renderPost({}, { tests: 1, gzAll: 1, gzResult: 1 })).toThrow(
      /examples\/recipes\/src\/blog\/throwing\.ts/,
    );
  });

  it("quotes the real numbers", () => {
    expect(page).toContain("219 tests");
    expect(page).toContain("4.6 KB");
    expect(page).toContain("367 bytes");
  });

  it("links to the playground, guides, comparison and recipes", () => {
    for (const href of [
      "/play/",
      "/docs/migrate/try-catch/",
      "/docs/compare/",
      "/docs/recipes/fetch-retry/",
    ])
      expect(page).toContain(`href="${href}"`);
  });
});

import { describe, expect, it } from "vitest";
import { checkLinks } from "./pages.js";
import { RECIPES_BASE, parseRecipe, renderRecipePage, renderRecipesIndex } from "./recipes.js";

const source = `/**
 * Read a config file
 *
 * It can fail two ways: not JSON, or the wrong fields.
 * \`tryCatch\` handles the first.
 *
 * Second paragraph & <more>.
 */
import { andThen, tryCatch, type Result } from "@betterjs-dev/result";
import type { Brand } from "@betterjs-dev/types";
import { readFileSync } from "node:fs";

export const x = 1;
`;

const test = `import { it } from "vitest";\nit("works", () => {});\n`;

describe("parseRecipe", () => {
  const r = parseRecipe("config-file", source);

  it("takes the title from the first line of the header comment", () => {
    expect(r.title).toBe("Read a config file");
  });

  it("joins the rest of the header into paragraphs", () => {
    expect(r.intro).toEqual([
      "It can fail two ways: not JSON, or the wrong fields. `tryCatch` handles the first.",
      "Second paragraph & <more>.",
    ]);
  });

  it("shows the code without the header comment", () => {
    expect(r.code.startsWith("import { andThen, tryCatch, type Result }")).toBe(true);
    expect(r.code).not.toContain("/**");
  });

  it("lists the BetterJS names it imports, per package, type-only ones included", () => {
    expect(r.imports).toEqual([
      { pkg: "result", names: ["andThen", "tryCatch", "Result"] },
      { pkg: "types", names: ["Brand"] },
    ]);
  });

  it("refuses a file without a header comment", () => {
    expect(() => parseRecipe("bad", "export const x = 1;\n")).toThrow(/bad: .*header comment/);
  });
});

describe("recipe pages", () => {
  const recipes = [
    parseRecipe("config-file", source),
    parseRecipe("second", source.replace("Read a config file", "Second one")),
  ];
  const page = renderRecipePage(recipes[0], { test, recipes });

  it("escapes the intro and turns backticks into code", () => {
    expect(page).toContain("<code>tryCatch</code> handles the first.");
    expect(page).toContain("Second paragraph &amp; &lt;more&gt;.");
  });

  it("links each imported name to its API entry", () => {
    expect(page).toContain('href="/docs/api/result/#andThen"');
    expect(page).toContain('href="/docs/api/types/#Brand"');
  });

  it("shows the highlighted recipe and the test that checks it", () => {
    expect(page).toContain("config-file.ts");
    expect(page).toContain("config-file.test.ts");
    expect(page).toMatch(/<span class="tk-k">import<\/span>/);
  });

  it("links to the next recipe", () => {
    expect(page).toContain(`href="${RECIPES_BASE}second/"`);
  });

  it("the index lists every recipe with its packages", () => {
    const index = renderRecipesIndex(recipes);
    expect(index).toContain(`href="${RECIPES_BASE}config-file/"`);
    expect(index).toContain("Read a config file");
    expect(index).toContain("Second one");
    expect(index).toMatch(/result.*types/s);
  });

  it("checkLinks follows recipe links too", () => {
    const pages = new Map([
      [RECIPES_BASE, renderRecipesIndex(recipes)],
      [`${RECIPES_BASE}config-file/`, page],
    ]);
    const broken = checkLinks(pages);
    expect(broken).toContain(`${RECIPES_BASE} → ${RECIPES_BASE}second/`);
    expect(broken).toContain(`${RECIPES_BASE}config-file/ → /docs/api/result/#andThen`);
  });
});

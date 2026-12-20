import { describe, expect, it } from "vitest";
import { GUIDES, MIGRATE_BASE, renderGuidePage, renderMigrateIndex } from "./migrate.js";

const filesFor = (guide) =>
  Object.fromEntries(
    guide.steps
      .flatMap((s) => [s.after, s.beforeFile].filter(Boolean))
      .map((f) => [f, `// ${f}\nconst x = 1;\n`]),
  );

describe("migration guides", () => {
  it("live under /docs/migrate/", () => {
    expect(MIGRATE_BASE).toBe("/docs/migrate/");
    expect(GUIDES.map((g) => g.slug)).toEqual(["try-catch", "zod"]);
  });

  it("every step names a tested after file", () => {
    for (const g of GUIDES)
      for (const s of g.steps) {
        expect(s.after).toMatch(/\.ts$/);
        expect(Boolean(s.beforeFile) !== Boolean(s.beforeCode)).toBe(true);
      }
  });

  it("show both versions of each step, labelled honestly", () => {
    const zod = GUIDES.find((g) => g.slug === "zod");
    const page = renderGuidePage(zod, filesFor(zod));
    expect(page).toContain("from zod's docs · not run by our CI");
    expect(page).toContain("tested in CI");
    expect(page).toContain(`// ${zod.steps[0].after}`);
    for (const s of zod.steps) expect(page).toContain(`id="${s.id}"`);
    const tc = GUIDES.find((g) => g.slug === "try-catch");
    expect(renderGuidePage(tc, filesFor(tc))).toContain("same results as the Result version");
  });

  it("refuses to render without a tested file", () => {
    const g = GUIDES[0];
    expect(() => renderGuidePage(g, {})).toThrow(/examples\/recipes\/src\/migrate\/try-catch\//);
  });

  it("the zod guide says when to stay with zod, with sources", () => {
    const zod = GUIDES.find((g) => g.slug === "zod");
    const page = renderGuidePage(zod, filesFor(zod));
    expect(page).toContain("Stay with zod if");
    expect(zod.facts.length).toBeGreaterThan(3);
    for (const f of zod.facts) expect(f.src).toMatch(/^https:\/\//);
  });

  it("the index links every guide", () => {
    const page = renderMigrateIndex();
    for (const g of GUIDES) expect(page).toContain(`href="${MIGRATE_BASE}${g.slug}/"`);
  });
});

import { describe, expect, it } from "vitest";
import { COMPARE_PATH, COMPARISONS, CHECKED_ON, renderComparePage } from "./compare.js";

const ours = Object.fromEntries(
  COMPARISONS.map((c) => [
    c.id,
    `import { x } from "@betterjs-dev/${c.pkg}";\nexport const y = 1;\n`,
  ]),
);
const page = renderComparePage(ours);

describe("comparison content", () => {
  it("has one tested BetterJS file per comparison", () => {
    expect(COMPARISONS.map((c) => c.id)).toEqual([
      "result",
      "validation",
      "async",
      "collections",
      "datetime",
      "immutable",
    ]);
  });

  it("backs every claim about another library with an https source", () => {
    for (const c of COMPARISONS) {
      expect(c.facts.length, c.id).toBeGreaterThan(0);
      for (const f of c.facts) expect(f.src, `${c.id}: ${f.text}`).toMatch(/^https:\/\//);
      for (const t of c.them) expect(t.url).toMatch(/^https:\/\//);
    }
  });

  it("gives both sides a reason to be picked", () => {
    for (const c of COMPARISONS) {
      expect(c.pickUs.length, c.id).toBeGreaterThan(0);
      expect(c.pickThem.length, c.id).toBeGreaterThan(0);
    }
  });
});

describe("renderComparePage", () => {
  it("is the compare page, marked current in the nav", () => {
    expect(COMPARE_PATH).toBe("/docs/compare/");
    expect(page).toContain(`<a href="${COMPARE_PATH}" aria-current="page">`);
  });

  it("shows our tested file and their code, labelled as not run by us", () => {
    expect(page).toContain("tested in CI");
    expect(page).toContain("not run by our CI");
    expect(page).toMatch(/neverthrow/);
    expect(page).toContain('<span class="tk-k">import</span>');
  });

  it("links every source in a new tab and says when it was checked", () => {
    for (const c of COMPARISONS)
      for (const f of c.facts) expect(page).toContain(`href="${f.src.replaceAll("&", "&amp;")}"`);
    expect(page).toContain(CHECKED_ON);
  });

  it("refuses to render without the tested file for a comparison", () => {
    expect(() => renderComparePage({ result: "x" })).toThrow(/validation/);
  });
});

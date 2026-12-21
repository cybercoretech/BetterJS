import { describe, expect, it } from "vitest";
import { cardInputs, cardProblems } from "./cards.js";

const packages = [
  {
    id: "result",
    version: "0.2.0",
    part: "BJS-RES-001",
    line: "result",
    what: "ok / err",
    exports: 15,
    tests: 40,
    gz: 367,
    deps: [],
  },
  {
    id: "http",
    version: "0.3.1",
    part: "BJS-HTP-010",
    line: "result",
    what: "fetch",
    exports: 17,
    tests: 68,
    gz: 2865,
    deps: ["result"],
  },
];
const lines = [{ id: "result", name: "Result line", color: "acid" }];
const stats = { packages: 2, tests: 108, gzipKB: "3.2", version: "0.3.1" };
const glyphs = { result: "<path/>", http: "<circle/>" };

describe("cardInputs", () => {
  it("lists what each card shows, with sizes as the card prints them", () => {
    expect(cardInputs(packages, lines, stats, glyphs)).toEqual({
      social: { packages: 2, tests: 108, gzipKB: "3.2" },
      result: {
        part: "BJS-RES-001",
        line: "Result line",
        color: "acid",
        what: "ok / err",
        exports: 15,
        tests: 40,
        gzip: "0.4 KB",
        deps: [],
        glyph: "<path/>",
      },
      http: {
        part: "BJS-HTP-010",
        line: "Result line",
        color: "acid",
        what: "fetch",
        exports: 17,
        tests: 68,
        gzip: "2.8 KB",
        deps: ["result"],
        glyph: "<circle/>",
      },
    });
  });

  it("leaves versions out, so a release never makes a card stale", () => {
    const released = packages.map((p) => ({ ...p, version: "9.9.9" }));
    expect(cardInputs(released, lines, { ...stats, version: "9.9.9" }, glyphs)).toEqual(
      cardInputs(packages, lines, stats, glyphs),
    );
  });
});

describe("cardProblems", () => {
  const drawn = cardInputs(packages, lines, stats, glyphs);

  it("passes when the cards were drawn from the current data", () => {
    expect(cardProblems(drawn, drawn)).toEqual([]);
  });

  it("names each stale card and what changed", () => {
    const now = cardInputs(
      packages.map((p) => (p.id === "http" ? { ...p, tests: 74 } : p)),
      lines,
      { ...stats, tests: 114 },
      glyphs,
    );
    expect(cardProblems(drawn, now)).toEqual([
      "site/assets/cards/social.png shows tests 108, the data says 114",
      "site/assets/cards/http.png shows tests 68, the data says 74",
    ]);
  });

  it("names a card that was never drawn, and one for a package that is gone", () => {
    const { result, ...withoutResult } = drawn;
    void result;
    expect(cardProblems(withoutResult, { ...drawn, extra: drawn.http })).toEqual([
      "site/assets/cards/result.png is missing",
      "site/assets/cards/extra.png is missing",
    ]);
    expect(cardProblems(drawn, withoutResult)).toEqual([
      "site/assets/cards/result.png is for a package the data doesn't have",
    ]);
  });

  it("asks for a record when there is none", () => {
    expect(cardProblems(undefined, drawn)).toEqual([
      "site/assets/cards/inputs.json is missing: run site/tools/build-assets.mjs",
    ]);
  });
});

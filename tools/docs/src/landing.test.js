import { describe, expect, it } from "vitest";
import { fillLanding, landingProblems } from "./landing.js";

const stats = { packages: 10, tests: 287, gzipKB: "7.1", version: "0.3.0" };

describe("landingProblems", () => {
  it("passes when every built-in data-stat value matches the data", () => {
    const html = `<b data-stat="packages">10</b> · <span data-stat="gzipKB">7.1</span>
      <span class="x" data-stat="version">0.3.0</span> <h2><span data-stat="packages">10</span> packages</h2>`;
    expect(landingProblems(html, stats)).toEqual([]);
  });

  it("names each value that drifted", () => {
    const html = `<b data-stat="packages">9</b><b data-stat="tests">219</b><b data-stat="version">0.3.0</b>`;
    expect(landingProblems(html, stats)).toEqual([
      'site/index.html: data-stat="packages" says 9, the data says 10',
      'site/index.html: data-stat="tests" says 219, the data says 287',
    ]);
  });

  it("flags a data-stat the data doesn't have", () => {
    expect(landingProblems(`<b data-stat="stars">5</b>`, stats)).toEqual([
      'site/index.html: data-stat="stars" is not in STATS',
    ]);
  });
});

describe("fillLanding", () => {
  it("writes each data-stat value from the data and changes nothing else", () => {
    const html = `<b class="n" data-stat="packages">9</b> packages · <span data-stat="version">0.2.0</span> on npm
      <h2><span data-stat="packages">9</span> packages.</h2>`;
    expect(fillLanding(html, stats))
      .toBe(`<b class="n" data-stat="packages">10</b> packages · <span data-stat="version">0.3.0</span> on npm
      <h2><span data-stat="packages">10</span> packages.</h2>`);
  });

  it("leaves a data-stat the data doesn't have alone, for the check to report", () => {
    expect(fillLanding(`<b data-stat="stars">5</b>`, stats)).toBe(`<b data-stat="stars">5</b>`);
  });

  it("leaves a page that already matches unchanged", () => {
    const html = `<b data-stat="tests">287</b>`;
    expect(fillLanding(html, stats)).toBe(html);
    expect(landingProblems(fillLanding(`<b data-stat="tests">1</b>`, stats), stats)).toEqual([]);
  });
});

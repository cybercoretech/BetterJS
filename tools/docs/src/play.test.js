import { describe, expect, it } from "vitest";
import { PLAY_PATH, renderPlayPage } from "./play.js";

const starters = [
  {
    slug: "results",
    title: "Results instead of exceptions",
    code: 'import { ok } from "@betterjs-dev/result";\nconsole.log(ok(1));\n',
  },
  { slug: "dates", title: "Dates & <times>", code: "console.log(1 < 2);\n" },
];
const versions = { result: "0.1.1", async: "0.2.0" };
const page = renderPlayPage(starters, versions);

describe("renderPlayPage", () => {
  it("is the playground, marked current in the nav", () => {
    expect(PLAY_PATH).toBe("/play/");
    expect(page).toContain(`<a href="${PLAY_PATH}" aria-current="page">`);
  });

  it("starts with the first starter in the editor, escaped", () => {
    expect(page).toMatch(
      /<textarea id="play-code"[^>]*>import \{ ok \} from "@betterjs-dev\/result";/,
    );
  });

  it("offers every starter in the picker", () => {
    expect(page).toContain('<option value="results">Results instead of exceptions</option>');
    expect(page).toContain('<option value="dates">Dates &amp; &lt;times&gt;</option>');
  });

  it("embeds the starters as JSON that can't close its script tag", () => {
    const json = page.match(
      /<script type="application\/json" id="play-starters">([\s\S]*?)<\/script>/,
    )[1];
    expect(JSON.parse(json)).toEqual(starters);
    expect(json).not.toContain("</");
  });

  it("says plainly what it does and does not do", () => {
    expect(page).toContain("not checked");
    expect(page).toContain("Web Worker");
    expect(page).toContain("result 0.1.1");
    expect(page).toContain('src="/js/play.js"');
  });
});

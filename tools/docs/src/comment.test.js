import { describe, expect, it } from "vitest";
import { blockTags, renderParts, summaryText } from "./comment.js";

const link = (target) => (target === 751 ? "#retry" : null);
const t = (text) => ({ kind: "text", text });
const code = (text) => ({ kind: "code", text });

describe("renderParts", () => {
  it("wraps text in paragraphs and splits on blank lines", () => {
    expect(renderParts([t("First line\ncontinues.\n\nSecond <para>.")], { link })).toBe(
      "<p>First line\ncontinues.</p>\n<p>Second &lt;para&gt;.</p>",
    );
  });

  it("renders inline code and links", () => {
    expect(
      renderParts(
        [
          { kind: "inline-tag", tag: "@link", text: "retry", target: 751 },
          t(", but returns a "),
          code("`Result<T>`"),
          t(" instead."),
        ],
        { link },
      ),
    ).toBe(
      '<p><a href="#retry"><code>retry</code></a>, but returns a <code>Result&lt;T&gt;</code> instead.</p>',
    );
  });

  it("leaves links to things outside the docs as plain code", () => {
    expect(
      renderParts(
        [
          t("throws an "),
          {
            kind: "inline-tag",
            tag: "@link",
            text: "Error",
            target: { packageName: "typescript" },
          },
        ],
        {
          link,
        },
      ),
    ).toBe("<p>throws an <code>Error</code></p>");
  });

  it("turns fenced code into a highlighted code card outside the paragraph", () => {
    const html = renderParts([t("Example:\n\n"), code('```ts\nconst a = "x";\n```')], {
      link,
      highlight: (src, lang) => `[${lang}]${src}`,
    });
    expect(html).toBe(
      '<p>Example:</p>\n<figure class="code-card"><figcaption><span>example.ts</span></figcaption><pre><code>[ts]const a = "x";</code></pre></figure>',
    );
  });

  it("returns an empty string for no parts", () => {
    expect(renderParts(undefined, { link })).toBe("");
    expect(renderParts([t("\n\n")], { link })).toBe("");
  });
});

describe("blockTags", () => {
  it("groups block tags by name", () => {
    const comment = {
      summary: [],
      blockTags: [
        { tag: "@example", content: [code("```ts\na()\n```")] },
        { tag: "@throws", content: [t("RangeError when limit < 1")] },
        { tag: "@example", content: [code("```ts\nb()\n```")] },
      ],
    };
    const tags = blockTags(comment);
    expect(tags.get("@example")).toHaveLength(2);
    expect(tags.get("@throws")[0][0].text).toBe("RangeError when limit < 1");
    expect(blockTags(undefined).size).toBe(0);
  });
});

describe("summaryText", () => {
  it("gives the first sentence as plain text, for indexes and meta descriptions", () => {
    expect(
      summaryText({
        summary: [
          { kind: "inline-tag", tag: "@link", text: "retry", target: 751 },
          t(", but returns a "),
          code("`Result`"),
          t(" instead of throwing.\n\nNever rejects."),
        ],
      }),
    ).toBe("retry, but returns a Result instead of throwing.");
    expect(summaryText(undefined)).toBe("");
  });
});

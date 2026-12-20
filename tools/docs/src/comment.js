// Turns TypeDoc comment parts into HTML for the API pages.
//
// The BetterJS sources use a small set of comment features: paragraphs,
// inline code, fenced code (in @example), and {@link} to other exports.
// Anything else is rendered as plain text.

const escText = (s) =>
  String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const escAttr = (s) => escText(s).replaceAll('"', "&quot;");

const FENCE = /^```(\w*)\n([\s\S]*?)\n?```$/;

/** A code card like the ones on the landing page. */
export function codeCard(
  source,
  { lang = "ts", caption = "example.ts", highlight = escText } = {},
) {
  return `<figure class="code-card"><figcaption><span>${escText(caption)}</span></figcaption><pre><code>${highlight(source, lang)}</code></pre></figure>`;
}

/**
 * Renders comment parts as HTML.
 * @param {Array} parts TypeDoc comment display parts
 * @param {{ link: (target: unknown) => string | null, highlight?: (src: string, lang: string) => string }} ctx
 */
export function renderParts(parts, { link, highlight = (s) => escText(s) }) {
  const blocks = [];
  let para = "";
  const flush = () => {
    if (para.trim()) blocks.push(`<p>${para.trim()}</p>`);
    para = "";
  };

  for (const part of parts ?? []) {
    if (part.kind === "text") {
      const pieces = part.text.split(/\n{2,}/);
      pieces.forEach((piece, i) => {
        if (i > 0) flush();
        para += escText(piece);
      });
    } else if (part.kind === "code") {
      const fence = FENCE.exec(part.text);
      if (fence) {
        flush();
        blocks.push(codeCard(fence[2], { lang: fence[1] || "ts", highlight }));
      } else {
        para += `<code>${escText(part.text.replace(/^`|`$/g, ""))}</code>`;
      }
    } else if (part.kind === "inline-tag") {
      const href = typeof part.target === "number" ? link(part.target) : null;
      const label = `<code>${escText(part.text)}</code>`;
      para += href ? `<a href="${escAttr(href)}">${label}</a>` : label;
    }
  }
  flush();
  return blocks.join("\n");
}

/** Block tags of a comment, grouped by tag name: Map<tag, content[]>. */
export function blockTags(comment) {
  const tags = new Map();
  for (const { tag, content } of comment?.blockTags ?? []) {
    if (!tags.has(tag)) tags.set(tag, []);
    tags.get(tag).push(content);
  }
  return tags;
}

/** First sentence of the summary as plain text. */
export function summaryText(comment) {
  const plain = (comment?.summary ?? [])
    .map((p) => (p.kind === "code" ? p.text.replace(/^`+|`+$/g, "") : p.text))
    .join("")
    .split(/\n{2,}/)[0]
    .replace(/\s+/g, " ")
    .trim();
  const end = plain.search(/\.(\s|$)/);
  return end === -1 ? plain : plain.slice(0, end + 1);
}

// Tiny TS + shell highlighter shared by the landing page and the API pages
// (tools/docs imports it to highlight examples at build time). No DOM use.

export const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

// ── tiny highlighter (TS + shell), enough for the snippets on this page ──
const TS =
  /(\/\/[^\n]*)|(`(?:\\.|[^`])*`|"(?:\\.|[^"])*"|'(?:\\.|[^'])*')|\b(import|from|export|const|let|if|for|of|return|await|async|function|type|class|extends|new|super|this|true|false)\b|\b([A-Z][A-Za-z]+)\b|\b(\d+)\b|\b([a-z][A-Za-z]*)(?=\()/g;
const SH = /(#[^\n]*)|\b(pnpm|npm|add|install)\b/g;
export function highlight(code, lang) {
  const re = lang === "sh" ? SH : TS;
  let out = "",
    last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index));
    const cls =
      lang === "sh"
        ? m[1]
          ? "c"
          : "f"
        : m[1]
          ? "c"
          : m[2]
            ? "s"
            : m[3]
              ? "k"
              : m[4]
                ? "t"
                : m[5]
                  ? "n"
                  : "f";
    out += `<span class="tk-${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

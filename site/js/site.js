// BetterJS landing page: live Result demo, line map, spec plates (copy buttons
// and the drawer live in chrome.js).
import { tryCatch, map, match } from "../vendor/betterjs-result-0.1.0.js";
import { PACKAGES, LINES, STATS, glyph } from "./packages.js";
import { esc, highlight } from "./highlight.js";
import "./chrome.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const P = Object.fromEntries(PACKAGES.map((p) => [p.id, p]));
const LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));

function paintCode(root = document) {
  $$("code[data-hl]", root).forEach((el) => {
    el.innerHTML = highlight(el.textContent, el.dataset.hl);
  });
}

// ── live demo: the real @betterjs-dev/result running in the page ──
function run(input) {
  const parsed = tryCatch(() => JSON.parse(input));
  const doubled = map(parsed, (v) => ({ n: v.n * 2 }));
  const message = match(doubled, {
    ok: (value) => `parsed: ${JSON.stringify(value)}`,
    err: (error) => `invalid JSON: ${error.message}`,
  });
  return { ok: doubled.ok, message };
}
function setInput(input) {
  const { ok, message } = run(input);
  $$("svg.track").forEach((svg) => {
    svg.dataset.state = ok ? "ok" : "err";
  });
  $$(".sw").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.input === input)));
  $("#o-input").textContent = `'${input}'`;
  const t = $("#o-track");
  t.textContent = ok ? "ok" : "err";
  t.className = ok ? "t-ok" : "t-err";
  $("#o-msg").textContent = message;
  $("#o-note").textContent = ok
    ? "No try, no catch, nothing thrown. Both outcomes are in the type."
    : "JSON.parse threw, tryCatch caught it, map was skipped. The error is a value now.";
}
$$(".sw").forEach((b) => b.addEventListener("click", () => setInput(b.dataset.input)));
setInput('{"n":21}');

// stats come from the package data, so the page and the cards never disagree
$$("[data-stat]").forEach((el) => {
  el.textContent = STATS[el.dataset.stat];
});

// ── line map ──
const INTERCHANGE = {
  validation: "result",
  datetime: "result",
  async: "result",
  immutable: "types",
};
$("#lines").innerHTML = LINES.map(
  (l) => `
  <div class="line" data-line="${l.id}">
    <p class="line-name">${l.name}</p>
    <div class="rail-row">${l.stops
      .map((id) => {
        const via = INTERCHANGE[id];
        return `<button class="st" type="button" data-pkg="${id}" aria-haspopup="dialog">
        <span class="ring${via ? " x" : ""}" style="--c2: var(--${LINE[via]?.color ?? l.color})">${glyph(id, { size: 26, stroke: 1.8 })}</span>
        <span class="txt"><b>${id}</b><small>${P[id].what}</small></span>
      </button>`;
      })
      .join("")}</div>
  </div>`,
).join("");

// ── spec plate sheet ──
const sheet = $("#sheet");
const maxGz = Math.max(...PACKAGES.map((p) => p.gz));
function openSheet(id) {
  const p = P[id],
    l = LINE[p.line];
  const pkg = `@betterjs-dev/${p.id}`;
  sheet.style.setProperty("--c", `var(--${l.color})`);
  $("#sheet-part").textContent = `PART ${p.part} · ${l.name.toUpperCase()}`;
  $("#sheet-body").innerHTML = `
    <div class="plate-head">
      <span class="ring">${glyph(p.id, { size: 32, stroke: 1.8 })}</span>
      <div><h3 id="sheet-title">${p.id}</h3><p>${pkg} · ${p.version}</p></div>
    </div>
    <p class="plate-blurb">${esc(p.blurb)}</p>
    <dl class="plate">
      <div><dt>exports</dt><dd>${p.exports}</dd></div>
      <div><dt>tests</dt><dd>${p.tests}</dd></div>
      <div><dt>gzip</dt><dd>${p.gz ? `${(p.gz / 1024).toFixed(1)}<small>KB</small>` : "0<small>bytes</small>"}</dd></div>
      <div><dt>depends on</dt><dd>${p.deps.length ? p.deps.join(", ") : "nothing"}</dd></div>
    </dl>
    <div class="gzbar" style="--w:${Math.max(2, (p.gz / maxGz) * 100).toFixed(1)}%"><span>${p.gz.toLocaleString("en")} bytes min + gzip · biggest package is ${maxGz.toLocaleString("en")}</span><i></i></div>
    <figure class="code-card"><figcaption><span>terminal</span><button class="copy" type="button" data-copy="pnpm add ${pkg}">copy<span class="sr"> install command</span></button></figcaption>
      <pre><code data-hl="sh">pnpm add ${pkg}</code></pre></figure>
    <figure class="code-card"><figcaption><span>example.ts</span><span class="muted">from the README</span></figcaption>
      <pre><code data-hl>${esc(p.example)}</code></pre></figure>
    <div class="plate-links">
      <a href="https://github.com/cybercoretech/BetterJS/tree/main/packages/${p.id}#readme" target="_blank" rel="noopener">README ↗<span class="sr"> (opens in a new tab)</span></a>
      <a href="https://www.npmjs.com/package/${pkg}" target="_blank" rel="noopener">npm ↗<span class="sr"> (opens in a new tab)</span></a>
    </div>`;
  paintCode(sheet);
  sheet.showModal();
  $("#sheet-body").scrollTop = 0;
}
$("#lines").addEventListener("click", (e) => {
  const st = e.target.closest(".st");
  if (st) openSheet(st.dataset.pkg);
});
$(".sheet-close").addEventListener("click", () => sheet.close());
sheet.addEventListener("click", (e) => {
  if (e.target === sheet) sheet.close();
});

paintCode();

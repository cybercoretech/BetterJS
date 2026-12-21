// Build the BetterJS asset pack: package icons (SVG + PNG), social and
// package cards (1200×630 PNG), app icons, favicon.ico and the manifest.
//
//   node site/tools/build-assets.mjs
//
// Needs Playwright (Chromium) and ImageMagick (`magick`, for favicon.ico).
// Playwright is not a repo dependency: set PLAYWRIGHT_FROM to a folder whose
// node_modules has it, or have it resolvable from here.
// Logo SVGs come from logo.py (fontTools); run that first if the mark changes.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGES, LINES, GLYPH, STATS } from "../js/packages.js";
import { cardInputs } from "../../tools/docs/src/cards.js";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(
  process.env.PLAYWRIGHT_FROM ? path.join(process.env.PLAYWRIGHT_FROM, "x.js") : import.meta.url,
);
const { chromium } = require("playwright");

const HEX = {
  acid: "#c6f432",
  cyan: "#4fd1ff",
  orange: "#ffb02e",
  bg: "#0a0c10",
  white: "#eeece4",
};
const out = (...p) => {
  const f = path.join(SITE, ...p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  return f;
};
const lineColor = (id) =>
  HEX[LINES.find((l) => l.id === PACKAGES.find((p) => p.id === id).line).color];

// 1. SVG icons: plain glyph (currentColor) and a coloured station roundel
for (const { id } of PACKAGES) {
  const body = GLYPH[id].replaceAll('class="f"', 'fill="currentColor"');
  fs.writeFileSync(
    out("assets/icons", `${id}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter" role="img" aria-label="${id}"><title>@betterjs-dev/${id}</title>${body}</svg>\n`,
  );
  const rb = body.replaceAll("currentColor", HEX.white);
  fs.writeFileSync(
    out("assets/icons/roundel", `${id}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${id}"><title>@betterjs-dev/${id}</title><circle cx="32" cy="32" r="29" fill="${HEX.bg}" stroke="${lineColor(id)}" stroke-width="5.4"/><g transform="translate(16 16) scale(1.333)" fill="none" stroke="${HEX.white}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">${rb}</g></svg>\n`,
  );
}

// 2. Rendered PNGs
const ORIGIN = "http://assets.local/";
const browser = await chromium.launch();
async function render(query, file, { w, h, scale = 1, transparent = false }) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  await ctx.route(
    (u) => u.href.startsWith(ORIGIN),
    (r) => {
      const fp = path.join(SITE, new URL(r.request().url()).pathname);
      fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: "" });
    },
  );
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}tools/card.html?${query}`);
  await page.waitForSelector("body[data-ready]");
  await page.screenshot({
    path: out(file),
    omitBackground: transparent,
    clip: { x: 0, y: 0, width: w, height: h },
  });
  await ctx.close();
  console.log("  ", file);
}

await render("kind=social", "assets/cards/social.png", { w: 1200, h: 630 });
// What the cards show, so `pnpm docs:build --check` can tell when one is stale.
fs.writeFileSync(
  out("assets/cards/inputs.json"),
  `${JSON.stringify(cardInputs(PACKAGES, LINES, STATS, GLYPH), null, 2)}\n`,
);
for (const { id } of PACKAGES) {
  await render(`kind=pkg&id=${id}`, `assets/cards/${id}.png`, { w: 1200, h: 630 });
  for (const s of [64, 128, 256])
    await render(`kind=icon&id=${id}&size=${s}`, `assets/icons/png/${id}-${s}.png`, {
      w: s,
      h: s,
      transparent: true,
    });
}
for (const s of [16, 32, 48])
  await render(`kind=app&size=${s}`, `tools/.ico-${s}.png`, { w: s, h: s });
await render("kind=app&size=180", "apple-touch-icon.png", { w: 180, h: 180 });
await render("kind=app&size=192", "icon-192.png", { w: 192, h: 192 });
await render("kind=app&size=512", "icon-512.png", { w: 512, h: 512 });
await render("kind=app&size=512&maskable", "maskable-512.png", { w: 512, h: 512 });
await browser.close();

// 3. favicon.ico from the small renders, then drop the temporaries
const ico = [16, 32, 48].map((s) => path.join(SITE, "tools", `.ico-${s}.png`));
execFileSync("magick", [...ico, path.join(SITE, "favicon.ico")]);
ico.forEach((f) => fs.unlinkSync(f));
console.log("   favicon.ico");

// 4. Web app manifest
fs.writeFileSync(
  out("site.webmanifest"),
  JSON.stringify(
    {
      name: "BetterJS",
      short_name: "BetterJS",
      start_url: "./",
      display: "standalone",
      background_color: HEX.bg,
      theme_color: HEX.bg,
      icons: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    null,
    2,
  ) + "\n",
);
console.log("   site.webmanifest");

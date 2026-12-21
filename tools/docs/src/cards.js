// The social and package cards (site/assets/cards/*.png) are drawn by a
// browser in site/tools/build-assets.mjs, which CI does not run. So the
// build records what each card shows in site/assets/cards/inputs.json, and
// `pnpm docs:build --check` compares that record with the data: a pull request
// that changes a card's numbers without redrawing it fails.
//
// Versions are left off the cards on purpose. A release changes them after
// every pull request is merged, so a card that showed one would always be
// out of date until someone redrew it by hand.

/** What each card shows, by card name: "social" and each package id. */
export function cardInputs(packages, lines, stats, glyphs) {
  const cards = {
    social: { packages: stats.packages, tests: stats.tests, gzipKB: stats.gzipKB },
  };
  for (const p of packages) {
    const line = lines.find((l) => l.id === p.line);
    cards[p.id] = {
      part: p.part,
      line: line?.name,
      color: line?.color,
      what: p.what,
      exports: p.exports,
      tests: p.tests,
      gzip: p.gz ? `${(p.gz / 1024).toFixed(1)} KB` : "0 bytes",
      deps: p.deps,
      glyph: glyphs[p.id],
    };
  }
  return cards;
}

const file = (name) => `site/assets/cards/${name}.png`;

/** Problems where the drawn cards differ from what the data would draw now. */
export function cardProblems(recorded, current) {
  if (!recorded) {
    return ["site/assets/cards/inputs.json is missing: run site/tools/build-assets.mjs"];
  }
  const problems = [];
  for (const [name, now] of Object.entries(current)) {
    const drawn = recorded[name];
    if (!drawn) {
      problems.push(`${file(name)} is missing`);
      continue;
    }
    for (const [key, value] of Object.entries(now)) {
      if (JSON.stringify(drawn[key]) !== JSON.stringify(value)) {
        problems.push(
          `${file(name)} shows ${key} ${JSON.stringify(drawn[key])}, the data says ${JSON.stringify(value)}`,
        );
      }
    }
  }
  for (const name of Object.keys(recorded)) {
    if (!(name in current)) problems.push(`${file(name)} is for a package the data doesn't have`);
  }
  return problems;
}

// The landing page ships real numbers in its HTML (for crawlers, link
// previews and readers without JavaScript); site.js then fills every
// data-stat from STATS. `pnpm docs:build` writes those numbers (so a release,
// which runs it, updates them) and `--check` fails when they have drifted.

const DATA_STAT = /(data-stat="([^"]+)"[^>]*>)([^<]*)</g;

/** The page with each data-stat value the data has written from it. */
export function fillLanding(html, stats) {
  return html.replace(DATA_STAT, (whole, open, key) =>
    key in stats ? `${open}${stats[key]}<` : whole,
  );
}

/** Problems where a data-stat value in the HTML differs from STATS. */
export function landingProblems(html, stats) {
  const problems = [];
  for (const [, , key, text] of html.matchAll(DATA_STAT)) {
    if (!(key in stats)) problems.push(`site/index.html: data-stat="${key}" is not in STATS`);
    else if (text.trim() !== String(stats[key])) {
      problems.push(
        `site/index.html: data-stat="${key}" says ${text.trim()}, the data says ${stats[key]}`,
      );
    }
  }
  return problems;
}

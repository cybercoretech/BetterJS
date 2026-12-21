// The landing page ships real numbers in its HTML (for crawlers, link
// previews and readers without JavaScript); site.js then fills every
// data-stat from STATS. This keeps the two from drifting apart.

/** Problems where a data-stat value in the HTML differs from STATS. */
export function landingProblems(html, stats) {
  const problems = [];
  for (const [, key, text] of html.matchAll(/data-stat="([^"]+)"[^>]*>([^<]*)</g)) {
    if (!(key in stats)) problems.push(`site/index.html: data-stat="${key}" is not in STATS`);
    else if (text.trim() !== String(stats[key])) {
      problems.push(
        `site/index.html: data-stat="${key}" says ${text.trim()}, the data says ${stats[key]}`,
      );
    }
  }
  return problems;
}

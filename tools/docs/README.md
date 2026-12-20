# @betterjs-dev/docs-tools

Private tooling (not published). Generates the docs on the website:

- `site/docs/api/`: the API reference, from the package sources with
  [TypeDoc](https://typedoc.org);
- `site/docs/recipes/`: the recipes, from the tested files in
  [`examples/recipes`](../../examples/recipes);
- `site/docs/compare/`: the comparison page. Its BetterJS code is tested in
  `examples/recipes/src/compare/`; the other libraries' code and every claim
  about them live in `src/compare.js`, each claim with a link to its source.
  Re-check those claims against their docs before changing `CHECKED_ON`.
- `site/docs/migrate/`: the migration guides (from try/catch, from zod). Their
  content is in `src/migrate.js`; every step's BetterJS code is a tested file in
  `examples/recipes/src/migrate/`. The try/catch "before" files are tested to
  behave like the "after" files; zod's code follows zod's docs and isn't run.
- `site/play/`: the playground. The page, `sucrase.js` (sucrase's TypeScript
  transform built for the browser with esbuild) and `packages.js` (every
  package's `dist/` as one module source each). The starters are the tested
  files in `examples/recipes/src/play/`. The page script is
  `site/js/play.js`; the parts without DOM (share links, import rewriting,
  output formatting, the worker) are `site/js/play-core.js`, tested here.

```sh
pnpm build            # packages resolve each other through dist/
pnpm docs:build       # write site/docs/ and site/play/ (`pnpm docs:api` is the same command)
pnpm --filter @betterjs-dev/docs-tools api:check   # CI: fail if the pages are stale
```

Both commands also fail when:

- an internal link points at an anchor that does not exist,
- a recipe has no test, or is missing from `examples/recipes/recipes.json`,
- a playground starter is missing from `"play"` in that file, or the reverse, or
- `site/js/packages.js` disagrees with the code about a package's export
  count, version or size (`gz` and `GZ_ALL`: minified + gzipped, measured by
  `src/sizes.js` the way bundlejs does, so they match the README badges).

So after changing a doc comment, an export, a version or a recipe: run
`pnpm docs:build` and commit `site/docs/` and `site/play/` (and `site/js/packages.js` if it
complains).

## Adding a recipe

1. Write `examples/recipes/src/<slug>.test.ts` first, then `<slug>.ts`.
2. Start `<slug>.ts` with a `/** … */` comment: the first line is the title,
   the paragraphs after it are the intro (`backticks` become code).
3. Add the slug to `examples/recipes/recipes.json` where it should appear.
4. `pnpm build && pnpm docs:build`, then commit.

The page shows the file as it is (minus the header comment), links every
name it imports from `@betterjs-dev/*` to its API entry, and shows the test.

| File             | Does                                                     |
| ---------------- | -------------------------------------------------------- |
| `src/types.js`   | TypeDoc type nodes → TypeScript text or highlighted HTML |
| `src/comment.js` | Doc comments → HTML (paragraphs, code, `{@link}`)        |
| `src/model.js`   | Groups exports per package, resolves link targets        |
| `src/pages.js`   | Page templates (index + one per package), link checker   |
| `src/recipes.js` | Recipe parsing and pages (index + one per recipe)        |
| `src/compare.js` | Comparison content (claims + sources) and page           |
| `src/migrate.js` | Migration guides content and pages                       |
| `src/sizes.js`   | Minified + gzipped package sizes                         |
| `src/play.js`    | Playground page, browser builds of sucrase + packages    |
| `src/cli.js`     | Runs TypeDoc, checks, writes or compares the pages       |

Code examples are highlighted at build time with `site/js/highlight.js`, the
same highlighter the landing page uses, so the pages need no JavaScript for it.

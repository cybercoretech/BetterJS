# @betterjs-dev/docs-tools

Private tooling (not published). Generates the API reference on the website,
`site/docs/api/`, from the package sources with [TypeDoc](https://typedoc.org).

```sh
pnpm build            # packages resolve each other through dist/
pnpm docs:api         # write site/docs/api/
pnpm --filter @betterjs-dev/docs-tools api:check   # CI: fail if the pages are stale
```

Both commands also fail when:

- an internal link points at an anchor that does not exist, or
- `site/js/packages.js` disagrees with the code about a package's export
  count or version (the landing page shows those numbers).

So after changing a doc comment, an export or a version: run `pnpm docs:api`
and commit `site/docs/api/` (and `site/js/packages.js` if it complains).

| File             | Does                                                     |
| ---------------- | -------------------------------------------------------- |
| `src/types.js`   | TypeDoc type nodes → TypeScript text or highlighted HTML |
| `src/comment.js` | Doc comments → HTML (paragraphs, code, `{@link}`)        |
| `src/model.js`   | Groups exports per package, resolves link targets        |
| `src/pages.js`   | Page templates (index + one per package), link checker   |
| `src/cli.js`     | Runs TypeDoc, checks, writes or compares the pages       |

Code examples are highlighted at build time with `site/js/highlight.js`, the
same highlighter the landing page uses, so the pages need no JavaScript for it.

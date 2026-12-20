// Package sizes as shown on the site: each package's dist bundled with its
// @betterjs-dev dependencies, minified and gzipped. That is how bundlejs
// measures, so the numbers match the size badges in the READMEs.

import path from "node:path";
import zlib from "node:zlib";
import { build } from "esbuild";

async function minGzip(root, ids, contents) {
  const result = await build({
    stdin: { contents, resolveDir: root, loader: "js" },
    bundle: true,
    minify: true,
    format: "esm",
    platform: "neutral",
    write: false,
    logLevel: "silent",
    alias: Object.fromEntries(
      ids.map((id) => [`@betterjs-dev/${id}`, path.join(root, "packages", id, "dist", "index.js")]),
    ),
  });
  const bytes = result.outputFiles[0].contents;
  // A types-only package bundles to nothing: report 0, not gzip's 20-byte header.
  return bytes.length === 0 ? 0 : zlib.gzipSync(bytes).length;
}

/**
 * Minified + gzipped bytes per package id, and `all` for every package in
 * one bundle (shared dependencies counted once). Packages must be built.
 */
export async function measureSizes(root, ids) {
  const sizes = {};
  for (const id of ids)
    sizes[id] = await minGzip(root, ids, `export * from "@betterjs-dev/${id}";`);
  sizes.all = await minGzip(
    root,
    ids,
    [...ids]
      .sort()
      .map((id) => `export * as ${id} from "@betterjs-dev/${id}";`)
      .join("\n"),
  );
  return sizes;
}

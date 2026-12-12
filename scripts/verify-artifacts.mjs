#!/usr/bin/env node
// Verifies that packed packages actually work for consumers.
//
// For every public package: run `pnpm pack`, extract the tarball into a fake
// node_modules, assert the published files are there (no sources), import each
// package at runtime, and type-check a consumer file against the declarations.
//
// Run `pnpm build` first: this checks the built artifacts, not the sources.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const packagesDir = path.join(root, "packages");
const tsc = path.join(root, "node_modules", ".bin", "tsc");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "betterjs-artifacts-"));
const consumer = path.join(tmp, "consumer");
const nodeModules = path.join(consumer, "node_modules");

const names = [];

try {
  fs.mkdirSync(nodeModules, { recursive: true });

  for (const dir of fs.readdirSync(packagesDir).sort()) {
    const pkgDir = path.join(packagesDir, dir);
    const manifestPath = path.join(pkgDir, "package.json");
    if (!fs.existsSync(manifestPath)) continue;

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    if (manifest.private) continue;
    names.push(manifest.name);

    const before = new Set(fs.readdirSync(pkgDir));
    execFileSync("pnpm", ["pack"], { cwd: pkgDir, stdio: "pipe" });
    const tgz = fs.readdirSync(pkgDir).find((file) => file.endsWith(".tgz") && !before.has(file));
    if (!tgz) throw new Error(`pnpm pack produced no tarball for ${manifest.name}`);
    const tgzPath = path.join(pkgDir, tgz);

    const dest = path.join(nodeModules, ...manifest.name.split("/"));
    fs.mkdirSync(dest, { recursive: true });
    execFileSync("tar", ["-xzf", tgzPath, "-C", dest, "--strip-components=1"], {
      stdio: "pipe",
    });
    fs.rmSync(tgzPath);

    // Only the files that were meant to ship.
    if (fs.existsSync(path.join(dest, "src"))) {
      throw new Error(`${manifest.name}: sources leaked into the tarball`);
    }
    for (const field of ["main", "types"]) {
      const target = manifest[field];
      if (target && !fs.existsSync(path.join(dest, target))) {
        throw new Error(`${manifest.name}: ${field} points at missing ${target}`);
      }
    }

    console.log(`packed and extracted ${manifest.name}`);
  }

  if (names.length === 0) throw new Error("no public packages found");

  // Runtime: every package must import by name.
  const runtimeCheck = path.join(consumer, "check.mjs");
  fs.writeFileSync(
    runtimeCheck,
    names.map((name) => `await import(${JSON.stringify(name)});`).join("\n") +
      "\nconsole.log('runtime imports OK');\n",
  );
  execFileSync(process.execPath, [runtimeCheck], { cwd: consumer, stdio: "inherit" });

  // Types: every package must resolve from a TypeScript consumer.
  const typeCheck = path.join(consumer, "check.ts");
  fs.writeFileSync(
    typeCheck,
    names.map((name) => `import ${JSON.stringify(name)};`).join("\n") + "\n",
  );
  execFileSync(
    tsc,
    [
      "--noEmit",
      "--strict",
      "--skipLibCheck",
      "--target",
      "es2022",
      "--module",
      "nodenext",
      "--moduleResolution",
      "nodenext",
      typeCheck,
    ],
    { cwd: consumer, stdio: "inherit" },
  );

  console.log(`artifact verification OK for ${names.length} packages`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

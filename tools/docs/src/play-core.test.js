import { describe, expect, it } from "vitest";
import {
  decodeShare,
  dependencyOrder,
  encodeShare,
  formatArgs,
  formatValue,
  rewriteImports,
} from "../../../site/js/play-core.js";

describe("share links", () => {
  it("round-trips code, including non-ASCII text", () => {
    const code = 'const s = "naïve — ✓";\nconsole.log(s);';
    const hash = encodeShare(code);
    expect(hash).toMatch(/^#code=[A-Za-z0-9_-]+$/);
    expect(decodeShare(hash)).toBe(code);
  });

  it("returns null for a hash that is not a share link", () => {
    expect(decodeShare("")).toBeNull();
    expect(decodeShare("#start")).toBeNull();
    expect(decodeShare("#code=%%%")).toBeNull();
  });
});

describe("rewriteImports", () => {
  const urls = { "@betterjs-dev/result": "blob:r", "@betterjs-dev/async": "blob:a" };
  const resolve = (s) => urls[s];

  it("points every BetterJS import at its module URL", () => {
    const src = [
      'import { ok } from "@betterjs-dev/result";',
      "import * as A from '@betterjs-dev/async';",
      'export { err } from "@betterjs-dev/result";',
      'import "@betterjs-dev/async";',
      'const m = await import("@betterjs-dev/result");',
    ].join("\n");
    const { code, unknown } = rewriteImports(src, resolve);
    expect(code).toBe(
      [
        'import { ok } from "blob:r";',
        'import * as A from "blob:a";',
        'export { err } from "blob:r";',
        'import "blob:a";',
        'const m = await import("blob:r");',
      ].join("\n"),
    );
    expect(unknown).toEqual([]);
  });

  it("reports imports it cannot provide", () => {
    const { unknown } = rewriteImports(
      'import { z } from "zod";\nimport x from "./local.js";',
      resolve,
    );
    expect(unknown).toEqual(["zod", "./local.js"]);
  });

  it("leaves strings that merely look like imports alone", () => {
    const src = 'console.log("from \\"zod\\"");';
    expect(rewriteImports(src, resolve)).toEqual({ code: src, unknown: [] });
  });
});

describe("dependencyOrder", () => {
  it("puts each package after the packages it imports", () => {
    const order = dependencyOrder({
      "@betterjs-dev/async": 'import { ok } from "@betterjs-dev/result";',
      "@betterjs-dev/validation": 'import { err } from "@betterjs-dev/result";',
      "@betterjs-dev/result": "export const ok = 1;",
    });
    expect(order.indexOf("@betterjs-dev/result")).toBe(0);
    expect(order).toHaveLength(3);
  });
});

describe("formatValue", () => {
  it("prints values the way a reader expects", () => {
    expect(formatValue({ ok: true, value: [1, "a"] })).toBe('{ ok: true, value: [1, "a"] }');
    expect(formatValue(undefined)).toBe("undefined");
    expect(formatValue(new Map([["a", 1]]))).toBe('Map(1) { "a" => 1 }');
    expect(formatValue(new Set([1, 2]))).toBe("Set(2) { 1, 2 }");
    expect(formatValue(new Date(Date.UTC(2026, 0, 2)))).toBe("2026-01-02T00:00:00.000Z");
    expect(formatValue(new RangeError("too big"))).toBe("RangeError: too big");
    expect(formatValue(function named() {})).toBe("[Function named]");
    expect(formatValue({ "~standard": 1, b: 2n })).toBe('{ "~standard": 1, b: 2n }');
  });

  it("survives circular structures", () => {
    const a = { name: "a" };
    a.self = a;
    expect(formatValue(a)).toBe('{ name: "a", self: [Circular] }');
  });

  it("prints top-level strings bare, like console.log", () => {
    expect(formatArgs(["got", 3, { ok: false }])).toBe("got 3 { ok: false }");
  });
});

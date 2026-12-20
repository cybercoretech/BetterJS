import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { measureSizes } from "./sizes.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

// Needs the packages built (dist/), like the rest of the docs tooling.
describe("measureSizes", () => {
  it("measures minified + gzipped bundles, the way bundlejs does", async () => {
    const sizes = await measureSizes(ROOT, ["result", "async", "types"]);
    expect(sizes.types).toBe(0); // types only: nothing at runtime
    expect(sizes.result).toBeGreaterThan(200);
    expect(sizes.result).toBeLessThan(1000);
    // async bundles its dependency on result, so it is the bigger one
    expect(sizes.async).toBeGreaterThan(sizes.result);
    // all of them together share one copy of result
    expect(sizes.all).toBeLessThan(sizes.result + sizes.async);
    expect(sizes.all).toBeGreaterThan(sizes.async);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

// Every playground starter runs on import and logs its results: this checks
// that each one still prints what the page promises.
async function run(file: string): Promise<unknown[][]> {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  await import(`./${file}.js`);
  const calls = log.mock.calls;
  log.mockRestore();
  return calls;
}

afterEach(() => vi.resetModules());

describe("playground starters", () => {
  it("results", async () => {
    expect(await run("results")).toEqual([
      ["next port is 8081"],
      ["not a port: http"],
      [{ ok: false, error: "not a port: http" }],
    ]);
  });

  it("validation", async () => {
    expect(await run("validation")).toEqual([
      [{ ok: true, value: { name: "Ada", age: 36 } }],
      [["name: expected string, got number", "age: must be 0 or more"]],
    ]);
  });

  it("retry", async () => {
    expect(await run("retry")).toEqual([
      ["attempt 1"],
      ["attempt 2"],
      ["attempt 3"],
      [{ ok: true, value: "it worked on attempt 3" }],
    ]);
  });

  it("collections", async () => {
    expect(await run("collections")).toEqual([
      [{ ada: 2, bo: 1 }],
      [[[1, 2], [3, 4], [5]]],
      [
        [
          [2, 4],
          [1, 3, 5],
        ],
      ],
    ]);
  });

  it("dates", async () => {
    expect(await run("dates")).toEqual([["2026-02-28"], ["1h 2m 3s"], [false]]);
  });

  it("immutable", async () => {
    expect(await run("immutable")).toEqual([["light", "dark"], [true]]);
  });
});

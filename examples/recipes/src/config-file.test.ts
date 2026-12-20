import { describe, expect, it } from "vitest";
import { loadConfig } from "./config-file.js";

describe("loadConfig", () => {
  it("returns the config when the file is valid", () => {
    expect(loadConfig('{ "host": "0.0.0.0", "port": 8080 }')).toEqual({
      ok: true,
      value: { host: "0.0.0.0", port: 8080 },
    });
  });

  it("keeps the optional field when it is there", () => {
    const result = loadConfig('{ "host": "a", "port": 1, "debug": true }');
    expect(result.ok && result.value.debug).toBe(true);
  });

  it("explains a file that is not JSON", () => {
    const result = loadConfig("{ host: ");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^config is not valid JSON: /);
  });

  it("lists every wrong field, not only the first", () => {
    expect(loadConfig('{ "host": 42, "port": 70000 }')).toEqual({
      ok: false,
      error: "config is invalid: host: expected string, got number; port: must be 1–65535",
    });
  });
});

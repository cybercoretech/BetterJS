import { describe, expect, it } from "vitest";
import { formatError, isRetryable, type HttpError } from "./index.js";

const at = { url: "https://example.com/a", method: "GET", attempts: 1 } as const;
const status = (code: number): Extract<HttpError, { kind: "status" }> => ({
  ...at,
  kind: "status",
  status: code,
  statusText: "",
  headers: new Headers(),
  body: "",
});

describe("isRetryable", () => {
  it("retries network errors and timeouts", () => {
    expect(isRetryable({ ...at, kind: "network", cause: new TypeError("x") })).toBe(true);
    expect(isRetryable({ ...at, kind: "timeout", ms: 10 })).toBe(true);
  });

  it("retries 408, 425, 429 and the temporary 5xx statuses", () => {
    for (const code of [408, 425, 429, 500, 502, 503, 504]) {
      expect(isRetryable(status(code)), String(code)).toBe(true);
    }
  });

  it("doesn't retry other statuses", () => {
    for (const code of [400, 401, 403, 404, 409, 422, 501, 505]) {
      expect(isRetryable(status(code)), String(code)).toBe(false);
    }
  });

  it("doesn't retry an abort, a bad request, or a body that arrived but was wrong", () => {
    const others: HttpError[] = [
      { ...at, kind: "aborted", reason: "stop" },
      { ...at, kind: "invalid", message: "bad URL" },
      { ...at, kind: "too-large", status: 200, limit: 10 },
      { ...at, kind: "parse", status: 200, cause: new SyntaxError("x") },
      { ...at, kind: "validation", status: 200, issues: [{ message: "x" }] },
    ];
    for (const error of others) expect(isRetryable(error), error.kind).toBe(false);
  });
});

describe("formatError", () => {
  it("writes one line for each kind", () => {
    const cases: [HttpError, string][] = [
      [
        { ...at, kind: "network", cause: new TypeError("fetch failed") },
        "GET https://example.com/a failed: fetch failed",
      ],
      [{ ...at, kind: "timeout", ms: 5000 }, "GET https://example.com/a timed out after 5000 ms"],
      [{ ...at, kind: "aborted", reason: "stop" }, "GET https://example.com/a was aborted"],
      [
        { ...status(404), statusText: "Not Found" },
        "GET https://example.com/a answered 404 Not Found",
      ],
      [
        { ...at, kind: "too-large", status: 200, limit: 1024 },
        "GET https://example.com/a: the body is over 1024 bytes",
      ],
      [
        { ...at, kind: "parse", status: 200, cause: new SyntaxError("x") },
        "GET https://example.com/a: the body is not valid JSON",
      ],
      [
        {
          ...at,
          kind: "validation",
          status: 200,
          issues: [
            { message: "expected number", path: ["user", { key: "id" }] },
            { message: "required" },
          ],
        },
        "GET https://example.com/a: the body failed validation: user.id: expected number; required",
      ],
      [
        { ...at, kind: "invalid", message: "both json and body were given" },
        "GET https://example.com/a: invalid request: both json and body were given",
      ],
    ];
    for (const [error, line] of cases) expect(formatError(error)).toBe(line);
  });

  it("names a cause that isn't an Error, and an answer with no status text", () => {
    expect(formatError({ ...at, kind: "network", cause: "offline" })).toBe(
      "GET https://example.com/a failed: offline",
    );
    expect(formatError(status(500))).toBe("GET https://example.com/a answered 500");
  });

  it("says how many attempts it made when there was more than one", () => {
    expect(formatError({ ...at, attempts: 3, kind: "timeout", ms: 100 })).toBe(
      "GET https://example.com/a timed out after 100 ms (3 attempts)",
    );
  });
});

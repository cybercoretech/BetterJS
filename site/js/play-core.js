// Playground logic that needs no DOM: share links, import rewriting, output
// formatting and the worker's source. Used by play.js in the page, by the
// worker itself (for formatting) and by the tests in tools/docs.

// ── share links: the code lives after "#", which browsers never send ──

const PREFIX = "#code=";

export function encodeShare(code) {
  let bin = "";
  for (const byte of new TextEncoder().encode(code)) bin += String.fromCharCode(byte);
  return PREFIX + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The code in a share link, or null if the hash isn't one. */
export function decodeShare(hash) {
  if (!hash || !hash.startsWith(PREFIX)) return null;
  const b64 = hash.slice(PREFIX.length).replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*$/.test(b64)) return null;
  try {
    const bin = atob(b64);
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(bin, (c) => c.charCodeAt(0)),
    );
  } catch {
    return null;
  }
}

// ── imports: bare "@betterjs-dev/x" specifiers become module URLs ──

const SPECIFIERS = [
  /(\bfrom\s*)(["'])([^"'\n]+)\2()/g, // import … from "x", export … from "x"
  /(\bimport\s*)(["'])([^"'\n]+)\2()/g, // import "x"
  /(\bimport\s*\(\s*)(["'])([^"'\n]+)\2(\s*\))/g, // import("x")
];

/**
 * Rewrites the module specifiers `resolve` knows to its URLs, and lists the
 * ones it doesn't (other npm packages, relative files).
 */
export function rewriteImports(code, resolve) {
  const unknown = [];
  let out = code;
  for (const re of SPECIFIERS) {
    out = out.replace(re, (whole, before, _q, spec, after) => {
      const url = resolve(spec);
      if (url === undefined) {
        if (!unknown.includes(spec)) unknown.push(spec);
        return whole;
      }
      return `${before}"${url}"${after}`;
    });
  }
  return { code: out, unknown };
}

const importsOf = (source) => {
  const found = [];
  rewriteImports(source, (spec) => {
    found.push(spec);
    return spec;
  });
  return found;
};

/** Package names ordered so each comes after the packages it imports. */
export function dependencyOrder(sources) {
  const order = [];
  const visit = (name, path = []) => {
    if (order.includes(name) || path.includes(name)) return;
    for (const dep of importsOf(sources[name] ?? ""))
      if (dep in sources) visit(dep, [...path, name]);
    order.push(name);
  };
  for (const name of Object.keys(sources)) visit(name);
  return order;
}

// ── output: console.log-style formatting that survives postMessage ──

const IDENT = /^[A-Za-z_$][\w$]*$/;

export function formatValue(value, seen = [], depth = 0) {
  switch (typeof value) {
    case "string":
      return JSON.stringify(value);
    case "bigint":
      return `${value}n`;
    case "function":
      return `[Function ${value.name || "anonymous"}]`;
    case "symbol":
      return value.toString();
    case "object":
      break;
    default:
      return String(value);
  }
  if (value === null) return "null";
  if (value instanceof Date) return isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (seen.includes(value)) return "[Circular]";
  if (depth > 5) return Array.isArray(value) ? "[Array]" : "[Object]";
  const inner = [...seen, value];
  const fmt = (v) => formatValue(v, inner, depth + 1);

  if (Array.isArray(value)) return `[${value.map(fmt).join(", ")}]`;
  if (value instanceof Map) {
    const items = [...value].map(([k, v]) => `${fmt(k)} => ${fmt(v)}`);
    return `Map(${value.size}) {${items.length ? ` ${items.join(", ")} ` : ""}}`;
  }
  if (value instanceof Set) {
    const items = [...value].map(fmt);
    return `Set(${value.size}) {${items.length ? ` ${items.join(", ")} ` : ""}}`;
  }
  const entries = Object.entries(value).map(
    ([k, v]) => `${IDENT.test(k) ? k : JSON.stringify(k)}: ${fmt(v)}`,
  );
  return entries.length ? `{ ${entries.join(", ")} }` : "{}";
}

/** One console line: top-level strings print bare, like console.log. */
export const formatArgs = (args) =>
  args.map((a) => (typeof a === "string" ? a : formatValue(a))).join(" ");

// ── the worker: captures console output, runs the module, reports back ──

/** Source of the module worker that runs `userUrl`. */
export function workerSource(coreUrl, userUrl) {
  return `import { formatArgs, formatValue } from ${JSON.stringify(coreUrl)};
const send = (type, text) => postMessage({ type, text });
for (const [method, type] of [["log", "log"], ["info", "log"], ["debug", "log"], ["warn", "warn"], ["error", "error"]]) {
  console[method] = (...args) => send(type, formatArgs(args));
}
const describe = (e) => (e instanceof Error ? formatValue(e) : "Uncaught " + formatValue(e));
self.addEventListener("unhandledrejection", (event) => {
  event.preventDefault(); // printed here, so not also in the page console
  send("error", describe(event.reason));
});
try {
  await import(${JSON.stringify(userUrl)});
  send("done", "");
} catch (error) {
  send("error", describe(error));
  send("done", "");
}
`;
}

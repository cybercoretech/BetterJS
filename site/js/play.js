// The playground: run TypeScript with BetterJS in a Web Worker.
// sucrase and the package sources load on the first run only.
import "./chrome.js";
import {
  decodeShare,
  dependencyOrder,
  encodeShare,
  rewriteImports,
  workerSource,
} from "./play-core.js";

const TIME_LIMIT = 5000;

const $ = (id) => document.getElementById(id);
const code = $("play-code");
const out = $("play-out");
const status = $("play-status");
const picker = $("play-starter");
const runBtn = $("play-run");
const starters = JSON.parse($("play-starters").textContent);

// ── starting code: a share link wins over the first starter ──

const shared = decodeShare(location.hash);
if (shared !== null) {
  const opt = new Option("Shared code", "shared", true, true);
  picker.prepend(opt);
  code.value = shared;
}

picker.addEventListener("change", () => {
  const starter = starters.find((s) => s.slug === picker.value);
  if (!starter) return;
  code.value = starter.code;
  history.replaceState(null, "", location.pathname);
  clearOutput();
});

// ── output ──

function clearOutput() {
  out.replaceChildren();
}

function print(type, text) {
  const line = document.createElement("span");
  line.className = `play-line play-${type}`;
  line.textContent = text;
  out.append(line);
}

$("play-clear").addEventListener("click", () => {
  clearOutput();
  status.textContent = "";
});

// ── tools: loaded once, on the first run ──

let tools;
function loadTools() {
  tools ??= Promise.all([import("/play/sucrase.js"), import("/play/packages.js")]).then(
    ([{ transform }, { SOURCES }]) => {
      const urls = {};
      for (const name of dependencyOrder(SOURCES)) {
        const { code: source } = rewriteImports(SOURCES[name], (spec) => urls[spec]);
        urls[name] = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
      }
      return { transform, urls };
    },
  );
  tools.catch(() => (tools = undefined)); // let the next run try again
  return tools;
}

// ── running ──

let current; // { worker, timer, urls }

function stop() {
  if (!current) return;
  current.worker.terminate();
  clearTimeout(current.timer);
  for (const url of current.urls) URL.revokeObjectURL(url);
  current = undefined;
}

async function run() {
  stop();
  clearOutput();
  runBtn.disabled = true;
  status.textContent = tools ? "running…" : "loading the compiler…";

  let loaded;
  try {
    loaded = await loadTools();
  } catch (error) {
    print("error", `Couldn't load the playground tools: ${error.message}`);
    status.textContent = "";
    runBtn.disabled = false;
    return;
  }
  status.textContent = "running…";

  let js;
  try {
    js = loaded.transform(code.value, {
      transforms: ["typescript"],
      disableESTransforms: true,
    }).code;
  } catch (error) {
    print("error", `SyntaxError: ${error.message}`);
    status.textContent = "";
    runBtn.disabled = false;
    return;
  }

  const { code: module, unknown } = rewriteImports(js, (spec) => loaded.urls[spec]);
  if (unknown.length) {
    print(
      "error",
      `Only @betterjs-dev packages can be imported here. Not available: ${unknown.join(", ")}`,
    );
    status.textContent = "";
    runBtn.disabled = false;
    return;
  }

  const userUrl = URL.createObjectURL(new Blob([module], { type: "text/javascript" }));
  const coreUrl = new URL("/js/play-core.js", location.href).href;
  const workerUrl = URL.createObjectURL(
    new Blob([workerSource(coreUrl, userUrl)], { type: "text/javascript" }),
  );
  const started = performance.now();
  const worker = new Worker(workerUrl, { type: "module", name: "betterjs-playground" });
  let done = false;

  current = {
    worker,
    urls: [userUrl, workerUrl],
    // Stops endless loops and forgotten timers alike.
    timer: setTimeout(() => {
      if (!done) {
        print("error", `Stopped after ${TIME_LIMIT / 1000} s: is there an endless loop?`);
        status.textContent = "stopped";
      }
      stop();
    }, TIME_LIMIT),
  };

  worker.addEventListener("message", ({ data }) => {
    if (data.type === "done") {
      done = true;
      status.textContent = `done in ${Math.round(performance.now() - started)} ms`;
      if (!out.childElementCount) print("hint", "(no output: use console.log to print values)");
      return;
    }
    print(data.type, data.text);
  });
  worker.addEventListener("error", (event) => {
    event.preventDefault();
    print("error", event.message || "The code could not be loaded.");
    status.textContent = "";
    done = true;
  });
  runBtn.disabled = false;
}

runBtn.addEventListener("click", run);
code.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    run();
  }
});

// ── share: the code goes in the link after "#", never to the server ──

$("play-share").addEventListener("click", async () => {
  history.replaceState(null, "", encodeShare(code.value));
  try {
    await navigator.clipboard.writeText(location.href);
    status.textContent = "link copied";
  } catch {
    status.textContent = "link is in the address bar";
  }
});

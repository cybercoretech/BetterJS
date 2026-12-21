# 🧰 BetterJS

[![CI](https://img.shields.io/github/actions/workflow/status/cybercoretech/BetterJS/ci.yml?branch=main&label=CI)](https://github.com/cybercoretech/BetterJS/actions/workflows/ci.yml)
[![licence: MIT](https://img.shields.io/npm/l/@betterjs-dev/result)](LICENSE)
[![types: TypeScript](https://img.shields.io/npm/types/@betterjs-dev/result)](https://betterjs.pages.dev/docs/api/)
[![docs](https://img.shields.io/badge/docs-betterjs.pages.dev-c6f432)](https://betterjs.pages.dev)

> ⚡ Making JavaScript development safer, more expressive, and more consistent.

BetterJS is a TypeScript-first ecosystem of focused, composable packages for
everyday JavaScript and TypeScript development. It is built around a simple
belief: **the safe path should be the default path**, with clear escape hatches
when you deliberately want something else.

---

## 🎯 Vision

JavaScript is wonderfully flexible, but that flexibility often trades away
predictability. BetterJS aims to give developers:

- 🛡️ **Safety by default** — explicit behavior, runtime validation where it is
  promised, and no silent surprises.
- 🧩 **Composability** — small, focused packages that work together without
  hidden coupling.
- 📚 **Quality as a feature** — documentation, types, and tests are treated as
  part of the product, not an afterthought.
- 🔮 **Room to grow** — a foundation that can support developer tooling and,
  eventually, language and compiler exploration.

The project grows incrementally: ship genuinely useful packages first, earn the
right to build bigger things later.

---

## 📦 Packages

| Package                     | Version                                                                                                                             | Size                                                                                                                                    | Status       | Purpose                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------- |
| `@betterjs-dev/result`      | [![npm](https://img.shields.io/npm/v/@betterjs-dev/result?label=npm)](https://www.npmjs.com/package/@betterjs-dev/result)           | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/result?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/result)           | ✅ Available | Explicit success/failure handling with `Result<T, E>`                         |
| `@betterjs-dev/async`       | [![npm](https://img.shields.io/npm/v/@betterjs-dev/async?label=npm)](https://www.npmjs.com/package/@betterjs-dev/async)             | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/async?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/async)             | ✅ Available | Bounded async control flow: retry, timeout, semaphores                        |
| `@betterjs-dev/validation`  | [![npm](https://img.shields.io/npm/v/@betterjs-dev/validation?label=npm)](https://www.npmjs.com/package/@betterjs-dev/validation)   | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/validation?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/validation)   | ✅ Available | Runtime validation and data-shape checking                                    |
| `@betterjs-dev/http`        | [![npm](https://img.shields.io/npm/v/@betterjs-dev/http?label=npm)](https://www.npmjs.com/package/@betterjs-dev/http)               | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/http?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/http)               | ✅ Available | A fetch client that returns a Result: timeouts, safe retries, schemas         |
| `@betterjs-dev/handler`     | [![npm](https://img.shields.io/npm/v/@betterjs-dev/handler?label=npm)](https://www.npmjs.com/package/@betterjs-dev/handler)         | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/handler?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/handler)         | ✅ Available | Route handlers: typed input from schemas, a `Result` turned into a `Response` |
| `@betterjs-dev/types`       | [![npm](https://img.shields.io/npm/v/@betterjs-dev/types?label=npm)](https://www.npmjs.com/package/@betterjs-dev/types)             | types only                                                                                                                              | ✅ Available | Reusable TypeScript types and type-level utilities                            |
| `@betterjs-dev/collections` | [![npm](https://img.shields.io/npm/v/@betterjs-dev/collections?label=npm)](https://www.npmjs.com/package/@betterjs-dev/collections) | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/collections?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/collections) | ✅ Available | Collection operations: grouping, partitioning, sorting                        |
| `@betterjs-dev/datetime`    | [![npm](https://img.shields.io/npm/v/@betterjs-dev/datetime?label=npm)](https://www.npmjs.com/package/@betterjs-dev/datetime)       | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/datetime?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/datetime)       | ✅ Available | Local-time date math, formatting and durations                                |
| `@betterjs-dev/immutable`   | [![npm](https://img.shields.io/npm/v/@betterjs-dev/immutable?label=npm)](https://www.npmjs.com/package/@betterjs-dev/immutable)     | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/immutable?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/immutable)     | ✅ Available | Immutable updates with structural sharing                                     |
| `@betterjs-dev/utils`       | [![npm](https://img.shields.io/npm/v/@betterjs-dev/utils?label=npm)](https://www.npmjs.com/package/@betterjs-dev/utils)             | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/utils?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/utils)             | ✅ Available | General-purpose helpers: assertions, guards, equality                         |
| `@betterjs-dev/core`        | [![npm](https://img.shields.io/npm/v/@betterjs-dev/core?label=npm)](https://www.npmjs.com/package/@betterjs-dev/core)               | [![size](https://img.shields.io/bundlejs/size/@betterjs-dev/core?label=gzip)](https://bundlejs.com/?q=@betterjs-dev/core)               | ✅ Available | Shared primitives: error base, typed emitter                                  |

> 🧭 The package list is a direction, not a promise. Packages ship when they are
> genuinely useful and meet the project's quality bar.

---

## 🚀 Quick start

Install a package with your favorite package manager:

```sh
pnpm add @betterjs-dev/result
```

Then use it:

```ts
import { ok, err, map, match, tryCatch } from "@betterjs-dev/result";

// Wrap code that might throw
const parsed = tryCatch(() => JSON.parse(input));

// Transform the success case, leave failures untouched
const doubled = map(ok(21), (n) => n * 2); // ok(42)

// Handle both cases in one place
const message = match(parsed, {
  ok: (value) => `✅ parsed ${JSON.stringify(value)}`,
  err: (error) => `❌ invalid JSON: ${String(error)}`,
});
```

See each package's README for the full API.

---

## 🛠️ Development

This is a pnpm workspace monorepo orchestrated with Turborepo.

```sh
# Install dependencies
pnpm install

# Build every package
pnpm build

# Run the test suites
pnpm test

# Type-check everything, type tests included
pnpm typecheck

# Lint
pnpm lint
```

### 🗂️ Repository layout

```text
BetterJS/
├── packages/          # One directory per published package
│   └── result/        # @betterjs-dev/result
├── BetterJS-Project-Plan.md
├── package.json       # Workspace root scripts
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.json      # Strict shared TypeScript base
```

### ✅ Quality bar

A package is release-ready only when it is strict-typed, tested on both happy
and failure paths, documented, and builds to usable JavaScript with type
declarations. TypeScript's compile-time checks are never treated as runtime
validation.

The types are tested too: `expectTypeOf` assertions, and `// @ts-expect-error`
lines for code that must not compile. Type-only tests live in each package's
`src/types.test-d.ts`, which Vitest never runs; others sit beside the runtime
tests. `pnpm typecheck` compiles all of them (through each package's
`tsconfig.test.json`), so a broken type fails CI.

---

## 🗺️ Roadmap

1. 🏗️ **Foundation** — monorepo, standards, CI, docs.
2. 🌱 **Core ecosystem** — the highest-value packages, released together.
3. 🌿 **Ecosystem expansion** — grow based on real developer needs.
4. 🔧 **Developer toolchain** — tooling that understands the ecosystem.
5. 🧪 **Compiler exploration** — isolated experiments informed by real usage.
6. 🧠 **Language exploration** — only where there is a clear rationale.

See [BetterJS-Project-Plan.md](./BetterJS-Project-Plan.md) for the full plan.

---

## 🤝 Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](./CONTRIBUTING.md);
questions and ideas go to [Discussions](https://github.com/cybercoretech/BetterJS/discussions),
and [good first issues](https://github.com/cybercoretech/BetterJS/labels/good%20first%20issue)
are a gentle way in. What a version number promises is in [STABILITY.md](./STABILITY.md).

- 📖 Read the project plan and standards before changing architecture.
- 🧪 Add tests for new behavior and regression tests for fixes.
- 📝 Update documentation in the same change as the behavior.
- 🚦 Make sure `pnpm build`, `pnpm test`, and `pnpm typecheck` pass.

---

## 📄 License

MIT

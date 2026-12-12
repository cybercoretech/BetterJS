# 🧰 BetterJS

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

| Package                     | Status       | Purpose                                                |
| --------------------------- | ------------ | ------------------------------------------------------ |
| `@nothingface1/result`      | ✅ Available | Explicit success/failure handling with `Result<T, E>`  |
| `@nothingface1/async`       | ✅ Available | Bounded async control flow: retry, timeout, semaphores |
| `@nothingface1/validation`  | ✅ Available | Runtime validation and data-shape checking             |
| `@nothingface1/types`       | ✅ Available | Reusable TypeScript types and type-level utilities     |
| `@nothingface1/collections` | ✅ Available | Collection operations: grouping, partitioning, sorting |
| `@nothingface1/datetime`    | ✅ Available | Local-time date math, formatting and durations         |
| `@nothingface1/immutable`   | ✅ Available | Immutable updates with structural sharing              |
| `@nothingface1/utils`       | ✅ Available | General-purpose helpers: assertions, guards, equality  |
| `@nothingface1/core`        | ✅ Available | Shared primitives: error base, typed emitter           |
| `@nothingface1/types`       | 🚧 Planned   | Reusable TypeScript types and type-level utilities     |
| `@nothingface1/immutable`   | 🚧 Planned   | Immutable data helpers and patterns                    |
| `@nothingface1/validation`  | 🚧 Planned   | Runtime validation and data-shape checking             |
| `@nothingface1/datetime`    | 🚧 Planned   | Date and time utilities                                |
| `@nothingface1/collections` | 🚧 Planned   | Collection abstractions and operations                 |
| `@nothingface1/utils`       | 🚧 Planned   | Carefully selected general-purpose utilities           |

> 🧭 The package list is a direction, not a promise. Packages ship when they are
> genuinely useful and meet the project's quality bar.

---

## 🚀 Quick start

Install a package with your favorite package manager:

```sh
pnpm add @nothingface1/result
```

Then use it:

```ts
import { ok, err, map, match, tryCatch } from "@nothingface1/result";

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

# Type-check everything
pnpm typecheck

# Lint
pnpm lint
```

### 🗂️ Repository layout

```text
BetterJS/
├── packages/          # One directory per published package
│   └── result/        # @nothingface1/result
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

Contributions are welcome once the foundation is published. The short version:

- 📖 Read the project plan and standards before changing architecture.
- 🧪 Add tests for new behavior and regression tests for fixes.
- 📝 Update documentation in the same change as the behavior.
- 🚦 Make sure `pnpm build`, `pnpm test`, and `pnpm typecheck` pass.

---

## 📄 License

MIT

# Architecture

System design, package boundaries, dependency rules, and the rationale behind
them. This document is the source of truth for how the repository is shaped;
update it in the same change that alters the architecture.

## Overview

BetterJS is a **pnpm workspace monorepo** orchestrated by **Turborepo**. Every
publishable unit is a package under `packages/`, written in TypeScript and
compiled to ESM JavaScript with type declarations.

```text
BetterJS/
├── packages/          # one directory per published package
├── eslint.config.js   # shared lint rules
├── tsconfig.json      # strict shared TypeScript base
├── turbo.json         # task graph (build → test/lint/typecheck)
├── pnpm-workspace.yaml
└── package.json       # workspace scripts
```

## Layers

The project is layered so each layer is useful on its own:

| Layer                | Contents                                       | Rule                                            |
| -------------------- | ---------------------------------------------- | ----------------------------------------------- |
| A. Core ecosystem    | The `@nothingface1/*` packages                 | Must stand alone and compose                    |
| B. Developer tooling | Shared config, build, test, release automation | Supports A; never changes A's runtime API       |
| C. Language/compiler | Isolated experiments                           | Never imported by A until promoted deliberately |

## Dependency direction

- Dependencies flow **downward**: higher-level packages may depend on lower-level
  foundations, never the reverse.
- **No circular dependencies** between packages.
- `core` is not a dumping ground. A helper belongs in the package that uses it
  unless at least three packages genuinely need it.
- Every dependency is declared explicitly in `package.json`; nothing relies on
  hoisting or registration order.

```text
types ──▶ core ──▶ { result, async, validation, collections, datetime, immutable, utils }
```

(The exact edges will be settled as packages are implemented; the direction
rule is fixed.)

## Build model

- Implementation language: **TypeScript**; consumers get **ESM JavaScript plus
  `.d.ts` declarations**.
- Module system: ESM (`"type": "module"`), resolved with `NodeNext`.
- Each package compiles with `tsc` into its own `dist/`, exports only through
  its `exports` map (`.` today), and ships `files: ["dist", "README.md"]`.
- Turborepo caches builds keyed on inputs; `test`, `lint`, and `typecheck`
  depend on `^build` so they run against fresh declarations.

## Strictness model

Two kinds of strictness, kept deliberately separate:

- **Development strictness** — compiler flags (`strict`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `verbatimModuleSyntax`), lint rules, tests, and CI.
- **Runtime strictness** — behavior users experience when code executes.

TypeScript's static types **do not** validate runtime data. Any package whose
API promises validation (e.g. `@nothingface1/validation`) must implement runtime
checks explicitly. Untrusted input (JSON, files, network, untyped JS callers)
enters as `unknown` and is narrowed deliberately.

## Adding a package

1. Create `packages/<name>/` with `package.json`, `tsconfig.json`, `src/`,
   `README.md`.
2. Set `name: "@nothingface1/<name>"`, `private` omitted, `exports` pointing at
   `dist/`.
3. Follow the `result` package layout: `src/index.ts` re-exports from focused
   modules; tests live beside sources as `*.test.ts`.
4. Confirm `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck` pass from the
   repo root.

## Isolation of future work

Compiler and language experiments live outside `packages/` (e.g. an
`experiments/` directory) until they have a design and a demonstrated
implementation path. Stable packages never depend on experiments.

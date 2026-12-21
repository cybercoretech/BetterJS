# Roadmap

Staged on purpose: each phase depends on the quality of the one before.

## Phase 1 — Foundation ✅

- Monorepo, strict TypeScript, shared standards.
- Documentation source of truth.
- Build, lint, test, typecheck and CI workflows.

## Phase 2 — Core ecosystem ✅

- ✅ `@betterjs-dev/result` — explicit success/failure handling.
- ✅ `@betterjs-dev/async` — bounded async utilities.
- ✅ `@betterjs-dev/validation` — runtime data-shape checking.
- ✅ `@betterjs-dev/types` — reusable type utilities.
- ✅ `@betterjs-dev/collections` — array and record operations.
- ✅ `@betterjs-dev/datetime` — date math, formatting and durations.
- ✅ `@betterjs-dev/immutable` — immutable updates with structural sharing.
- ✅ `@betterjs-dev/utils` — general-purpose helpers.
- ✅ `@betterjs-dev/core` — shared primitives (error base, typed emitter).
- Next: ecosystem expansion (Phase 3) and real-world feedback.
- A coherent first release rather than a large set of empty packages.

## Phase 3 — Ecosystem expansion 🚧

- ✅ `@betterjs-dev/http` — a fetch client that returns a `Result`.
- ✅ `@betterjs-dev/handler` — route handlers that return a `Result`.
- Expand coverage based on real developer needs.
- Improve interoperability and refine package boundaries from usage.
- Strengthen examples, guides and API documentation.

## Phase 4 — Developer toolchain

- Tooling that inspects, validates, tests and explains BetterJS projects.
- Automate repetitive workflows; keep tools aligned with public APIs.

## Phase 5 — Compiler exploration

- Research compiler architecture and implementation options.
- Prototype in an isolated experimental area.
- Evaluate interoperability with JavaScript and TypeScript.

## Phase 6 — Language exploration

- Formalize language goals and design principles.
- Explore syntax, semantics, type behavior and runtime model.
- Promise nothing until design and implementation justify it.

## Phase 7 — Public ecosystem maturity

- Reliable unified releases, migration guidance and compatibility.
- Community contribution processes, documentation and examples.

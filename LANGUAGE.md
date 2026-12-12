# Language

Long-term language vision, design principles, terminology and research.

> ⚠️ **Nothing in this document is implemented.** It records direction and open
> questions only. Do not document or describe any of it as existing
> functionality, and do not let stable packages depend on it.

## Why a language layer at all

BetterJS starts as a JavaScript/TypeScript ecosystem. A language layer would
only earn its place if building and using the ecosystem surfaced problems that
libraries cannot fix: expressiveness limits, repeated unsafe patterns, or
tooling gaps that a compiler could remove.

The plan is to collect those problems from real usage first, then design.

## Principles (proposed)

- **Gradual by design.** Interoperate with JavaScript and TypeScript; no
  all-or-nothing rewrite.
- **Safety without ceremony.** The safe path should be the shortest path.
- **Explicit over magic.** Same principle as the packages.
- **No lock-in.** Code should stay consumable by ordinary JS tooling.
- **Evidence-driven.** Every language feature answers an observed problem.

## Terminology

| Term               | Meaning                                        |
| ------------------ | ---------------------------------------------- |
| BetterJS ecosystem | The published `@better-js/*` packages          |
| BetterJS compiler  | A hypothetical compiler for the language layer |
| BetterJS language  | The hypothetical language itself               |

## Open research questions

- What would a compiler over JS/TS buy that a type-aware library cannot?
- Can runtime guarantees (validation, exhaustiveness) be expressed in types
  without lying about what the runtime does?
- How do we keep sourcemaps, editor tooling and debugging intact?
- What is the smallest language surface that solves the real problems?

## Status

Exploration only. No compiler, language, or syntax exists. Any experiment will
live outside `packages/` until it is demonstrably worth promoting.

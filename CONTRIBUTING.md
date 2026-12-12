# Contributing

Thanks for helping make BetterJS better. This guide covers local setup, the
workflow, and what a good contribution looks like.

## Setup

Requirements: Node.js 20+, pnpm 12+, git.

```sh
git clone https://github.com/cybercoretech/BetterJS.git
cd BetterJS
pnpm install
```

## Scripts

Run these from the repository root:

| Command             | Does                                |
| ------------------- | ----------------------------------- |
| `pnpm build`        | Compiles every package to `dist/`   |
| `pnpm test`         | Runs the Vitest suites              |
| `pnpm typecheck`    | Type-checks without emitting        |
| `pnpm lint`         | Runs ESLint                         |
| `pnpm format`       | Formats with Prettier               |
| `pnpm format:check` | Verifies formatting without writing |

All four of `build`, `test`, `lint`, and `typecheck` must pass before a pull
request is mergeable.

## Workflow

1. Create a branch off `main` with a descriptive name.
2. Make one logical change at a time.
3. Add or update tests for the change.
4. Update the documentation (README, doc comments) in the same commit.
5. Verify locally:
   ```sh
   pnpm build && pnpm test && pnpm lint && pnpm typecheck
   ```
6. Commit using Conventional Commits, e.g.
   `feat(result): add andThen combinator`.
7. Open a pull request describing the change and its motivation.

## Adding a package

Follow `ARCHITECTURE.md` ("Adding a package"):

- `packages/<name>/` with `package.json`, `tsconfig.json`, `src/`, `README.md`.
- `src/index.ts` re-exports from focused modules; tests beside sources.
- Confirm the root scripts pass with the new package included.

## What we look for

- Correct, documented behavior with tests on happy and failure paths.
- Explicit handling of untrusted input; no silent coercion.
- Small public APIs and no unrequested abstractions.
- Consistency with the existing packages (`@better-js/result` is the reference).

## Reporting bugs

Open an issue with a minimal reproduction, expected vs. actual behavior, and
your environment (Node and pnpm versions).

## Standards

Read `STANDARDS.md` before contributing. It is the short version of every
convention this repository enforces.

# Standards

TypeScript, API, naming, testing, documentation, and code-quality standards for
every BetterJS package. These are enforceable expectations, not suggestions.

## TypeScript

- Enable strict mode plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`.
- Avoid `any`. If it is unavoidable, justify it in a comment.
- Accept untrusted data as `unknown` and narrow it explicitly.
- Make nullability and optionality explicit in every public signature.
- Prefer clear public types over clever type machinery.
- Use `import type` for type-only imports.
- Never claim compile-time types provide runtime validation.

## API design

- Explicit names, predictable behavior, no hidden global state.
- Functions are small and composable; a package exports a small, intentional
  surface.
- Error behavior is documented. Failures are values (`Result`) where the caller
  can reasonably handle them; exceptions are reserved for genuinely exceptional
  cases.
- Opt-outs from safe defaults are visible and intentional.
- Breaking changes follow [STABILITY.md](STABILITY.md) and are documented in the changeset.

## Naming

- Packages: `@betterjs-dev/<lowercase-kebab>`.
- Files: `lowercase-kebab.ts` for modules, `*.test.ts` for tests.
- Types and interfaces: `PascalCase`. Values and functions: `camelCase`.
- Constants: `SCREAMING_SNAKE_CASE` only for true constants.

## Runtime safety

- Validate at the boundary where an API promises it.
- Do not silently coerce values unless coercion is part of the documented
  contract.
- Ensure every failure mode is reachable, documented, and tested.

## Testing

- Use **Vitest**. Tests live beside the source as `src/*.test.ts`.
- Cover normal behavior, edge cases, and failure paths.
- Test runtime behavior independently of compile-time checks.
- Add a regression test for every fixed defect.
- Verify built artifacts and entry points, not only source files.
- Keep tests deterministic and CI-friendly.

## Documentation

- Every public export has a doc comment with an example.
- Each package has a `README.md` with install, usage, API table, and design
  notes.
- Document trade-offs, not just decisions.
- Update docs in the same change as the behavior they describe.

## Code quality and formatting

- **ESLint** (flat config, `typescript-eslint`) for static analysis.
- **Prettier** for formatting (`pnpm format`).
- Root scripts are the canonical commands: `pnpm build`, `pnpm test`,
  `pnpm lint`, `pnpm typecheck`.
- Formatting is never a substitute for API design or tests.

## Commits and pull requests

- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`,
  `chore:`.
- One logical change per commit.
- A pull request passes build, lint, typecheck, and tests before merge.

# BetterJS — Project Plan

> **Project status:** Foundational direction and architecture decisions approved; implementation plan established.  
> **Working environment:** Omarchy Linux, local-first development.  
> **Last consolidated:** December 11, 2026.

---

## 1. Project vision

BetterJS is an ambitious effort to make JavaScript development safer, more expressive, more consistent, and more productive.

The goal is not merely to publish a handful of utility functions. BetterJS is intended to grow into an **ecosystem-plus**: a coherent ecosystem of libraries and developer tools, with the longer-term ambition of exploring a compiler and eventually a language layer.

The project has two ambitions:

1. **Ecosystem ambition:** deliver useful, dependable packages that improve everyday JavaScript and TypeScript development.
2. **Language/toolchain ambition:** build the tooling and foundations that could eventually support a more capable language experience.

The project should earn that ambition incrementally. Start with a high-quality foundation and useful packages; do not begin by trying to build an entirely new language.

### Guiding principles

- Improve the developer experience without needlessly fighting the JavaScript ecosystem.
- Prefer explicit, predictable behavior over surprising magic.
- Make safety the default while allowing deliberate escape hatches.
- Keep APIs cohesive across packages.
- Treat documentation, tests, types, and tooling as product features.
- Build in public-ready quality from the beginning, even while development is local.
- Keep the architecture extensible enough to support future tooling and language work without making the first release unnecessarily complicated.

---

## 2. Decisions that are locked

These are the decisions explicitly approved for the project.

| Area | Decision |
|---|---|
| Project direction | **Ecosystem-plus** |
| Ambition | **Both** — ecosystem/toolchain now, with eventual language ambitions |
| Implementation language | **TypeScript** |
| Strictness | **Strict by default** |
| Release strategy | **Unified releases** |
| Initial development environment | Local development on the user's Omarchy Linux machine |
| Intended publication path | Local Git repository → GitHub → npm |

### What the decisions mean

#### TypeScript implementation

Implement BetterJS in TypeScript and publish JavaScript artifacts with TypeScript declarations. TypeScript is the implementation language; consumers should be able to use the resulting packages from normal JavaScript projects as well as TypeScript projects.

#### Strict by default

Safety-oriented behavior should be the default wherever BetterJS controls the behavior. Development-time checks and runtime guarantees are related but distinct:

- **Development strictness** covers compiler checks, linting, diagnostics, tests, and tooling.
- **Runtime strictness** covers the behavior users actually experience when BetterJS code executes.

Do not imply that TypeScript's compile-time checks automatically provide runtime validation. Runtime checks must be implemented where they are part of a package's contract.

Where a less restrictive behavior is genuinely useful, provide a clear and intentional opt-out rather than weakening the default.

#### Unified releases

Use one coordinated version and release strategy across the BetterJS package family. The packages should evolve as one product ecosystem, rather than each package drifting onto an unrelated release cadence.

---

## 3. Product scope and layers

BetterJS is planned as a layered project. The first layer should be useful on its own; later layers build on it.

### Layer A — Core ecosystem

The initial product is a family of focused, composable packages. The proposed package areas are:

| Package | Intended responsibility |
|---|---|
| `@nothingface1/core` | Shared foundations and common primitives |
| `@nothingface1/result` | Explicit success/failure result handling |
| `@nothingface1/types` | Reusable TypeScript types and type-level utilities |
| `@nothingface1/async` | Async control-flow and promise-related utilities |
| `@nothingface1/immutable` | Immutable data helpers and patterns |
| `@nothingface1/validation` | Runtime validation and data-shape checking |
| `@nothingface1/datetime` | Date and time utilities |
| `@nothingface1/collections` | Useful collection abstractions and operations |
| `@nothingface1/utils` | Carefully selected general-purpose utilities |

These are the proposed initial package boundaries, not a requirement to implement every package before the first useful release. Keep packages focused and avoid creating a package merely to house a couple of unrelated helpers.

### Layer B — Developer tooling

Build tooling that makes the ecosystem pleasant to develop with and consume. The planned tooling areas include:

- Consistent project configuration and scripts.
- TypeScript build and declaration generation.
- Linting and formatting.
- Automated tests.
- Documentation generation.
- Coordinated versioning and release automation.
- CI checks for pull requests and releases.

### Layer C — Language and compiler exploration

The longer-term ambition includes exploring a compiler and a language layer.

This is a later phase, not part of the initial package implementation. It should be informed by real limitations encountered while building and using the ecosystem. Keep language experiments isolated from stable package APIs until there is a compelling design and a practical implementation path.

---

## 4. Repository and workspace architecture

### Proposed repository model

Use a **pnpm workspace monorepo**, with **Turborepo** coordinating tasks across packages.

This structure supports shared standards, coordinated releases, and clear package boundaries while keeping the repository manageable.

### Proposed top-level layout

```text
betterjs/
├── .github/
│   └── workflows/
├── docs/
├── packages/
│   ├── core/
│   ├── result/
│   ├── types/
│   ├── async/
│   ├── immutable/
│   ├── validation/
│   ├── datetime/
│   ├── collections/
│   └── utils/
├── tooling/
├── tests/
├── README.md
├── ARCHITECTURE.md
├── STANDARDS.md
├── LANGUAGE.md
├── ROADMAP.md
├── CONTRIBUTING.md
├── IMPLEMENTATION_PLAN.md
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── turbo.json
├── tsconfig.json
├── .gitignore
└── LICENSE
```

The exact layout can be refined during repository creation. The important architectural commitments are a workspace monorepo, focused packages, shared TypeScript standards, and unified releases.

### Package boundaries

Each package should:

- Have one clear responsibility.
- Expose a deliberate public API.
- Avoid depending on unrelated packages.
- Declare dependencies explicitly.
- Include tests and package-level documentation.
- Build to distributable JavaScript and type declarations.
- Avoid leaking internal implementation details into its public API.

Shared code belongs in an appropriate shared package rather than being copied between packages. At the same time, avoid turning `core` into a dumping ground for every abstraction.

### Dependency direction

Keep dependencies understandable and avoid circular package dependencies. Low-level shared foundations may be used by higher-level packages; higher-level packages should not become hidden prerequisites for foundational packages.

---

## 5. Technology choices

The initial implementation plan proposed the following stack.

| Concern | Planned technology |
|---|---|
| Implementation | TypeScript |
| Runtime | Node.js |
| Package manager | pnpm |
| Monorepo task orchestration | Turborepo |
| Testing | Vitest |
| Linting | ESLint |
| Formatting | Prettier |
| Documentation/API reference | TypeDoc |
| Versioning and release management | Changesets |
| Continuous integration | GitHub Actions |
| Publication target | npm |

These are the proposed project tools for the initial repository. Confirm installed versions and current compatibility on the Omarchy machine before setup rather than assuming a particular version is already installed.

### Tooling standards

- Pin and record tool versions through the repository's package manager and lockfile.
- Prefer reproducible commands that work from a clean checkout.
- Keep formatting and linting consistent across packages.
- Make tests and builds runnable from the repository root.
- Ensure package artifacts can be tested before publication.
- Keep CI aligned with the same scripts contributors run locally.

---

## 6. Foundational project specifications

The following documents are the repository's source of truth. They should be created early and updated as decisions become concrete.

| Document | Purpose |
|---|---|
| `README.md` | Project introduction, goals, installation, usage, status, and links |
| `ARCHITECTURE.md` | System design, package boundaries, dependency rules, and architectural rationale |
| `STANDARDS.md` | TypeScript, API, naming, testing, documentation, and code-quality standards |
| `LANGUAGE.md` | Long-term language vision, design principles, terminology, and research; clearly distinguish ideas from implemented features |
| `ROADMAP.md` | Phases, priorities, milestones, and project direction |
| `CONTRIBUTING.md` | Local setup, scripts, branch/PR expectations, tests, and contribution workflow |
| `IMPLEMENTATION_PLAN.md` | Concrete build order and repository implementation tasks |

### Documentation rules

- Mark proposed or experimental features as such.
- Do not document future compiler or language ideas as existing functionality.
- Document public APIs with examples.
- Explain important trade-offs, not just the final decision.
- Keep the README approachable; put deep technical detail in the appropriate specification.
- Update documentation in the same change that alters behavior or architecture.

---

## 7. Engineering standards

### TypeScript

- Use strict TypeScript settings.
- Avoid `any` unless there is a documented, justified reason.
- Prefer `unknown` at untrusted boundaries and narrow it deliberately.
- Make nullability and optionality explicit.
- Prefer clear, useful public types over clever but opaque type machinery.
- Keep generated declarations accurate and usable by consumers.
- Separate compile-time type guarantees from runtime guarantees.

### API design

- Favor explicit names and predictable behavior.
- Keep functions focused and composable.
- Avoid hidden global state and surprising side effects.
- Make error behavior intentional and documented.
- Prefer consistent conventions across packages.
- Preserve a small, understandable public surface.
- Treat breaking changes deliberately under the unified release policy.

### Runtime safety

- Validate untrusted input at runtime where the API promises validation.
- Do not claim that static TypeScript types validate data received from JSON, files, networks, or JavaScript callers.
- Make failure modes explicit.
- Ensure opt-outs are visible and intentional.
- Avoid silently coercing values unless coercion is part of the documented contract.

### Testing

- Use Vitest for automated tests.
- Test normal behavior, edge cases, and failure paths.
- Test runtime behavior independently of TypeScript's compile-time checks.
- Add regression tests for fixed defects.
- Verify package entry points and built artifacts, not only source files.
- Keep tests deterministic and suitable for CI.

### Code quality and formatting

- Use ESLint for static analysis and code-quality rules.
- Use Prettier for consistent formatting.
- Keep scripts and configuration centralized where practical.
- Do not let formatting preferences become a substitute for API design or tests.

### Documentation

- Provide usage examples for public APIs.
- Document errors, edge cases, and runtime behavior.
- Generate API reference material with TypeDoc where appropriate.
- Keep examples aligned with actual exported APIs.

---

## 8. Unified versioning and release model

BetterJS will use a unified release strategy.

The intended model is:

- Coordinate package versions across the BetterJS package family.
- Use Changesets to record release intent and help automate versioning/changelog work.
- Keep release notes understandable and tied to user-visible changes.
- Run tests and builds before publishing.
- Publish package artifacts to npm only after release checks pass.
- Keep Git tags and GitHub releases aligned with published versions.

The exact automation and permissions should be configured during the release-tooling phase. Do not publish placeholder packages simply to make the package list look complete.

---

## 9. Development environment and local-first workflow

### Working location

The planned local project directory is:

```text
~/Projects/betterjs/
```

Development will happen directly on the user's Omarchy Linux machine.

### Workflow

```text
Omarchy workstation
       |
       v
Local BetterJS repository
       |
       v
Local development, tests, and builds
       |
       v
Git commits
       |
       v
GitHub repository
       |
       v
Coordinated npm releases
```

GitHub and npm are eventual publication destinations. The local repository is the starting point and source of day-to-day development.

### Environment setup rule

Before installing or changing development tools:

1. Inspect the existing environment.
2. Check which relevant tools are already installed and their versions.
3. Check the current Node.js and package-manager setup.
4. Identify gaps.
5. Install or configure only what is needed.
6. Verify the resulting setup with actual version and command checks.

This avoids needlessly replacing a working Omarchy development environment.

Because Omarchy is a frequently updated, bleeding-edge system, system-level toolchain changes should be treated carefully. If an update changes the kernel or other system-level components and requests a reboot, reboot before assuming the environment is in a fully consistent state.

---

## 10. Initial repository implementation plan

The first implementation should establish a sound repository, not rush into a large number of half-finished utilities.

### Phase 0 — Inspect the workstation

- [ ] Confirm the intended project directory: `~/Projects/betterjs/`.
- [ ] Inspect Git availability and configuration.
- [ ] Inspect Node.js and its version.
- [ ] Inspect pnpm availability and version.
- [ ] Inspect TypeScript/tooling availability where relevant.
- [ ] Check whether the directory already contains project files.
- [ ] Record the environment before making changes.

**Exit condition:** a clear, verified picture of the existing development environment.

### Phase 1 — Create the repository foundation

- [ ] Create the local project directory if needed.
- [ ] Initialize Git.
- [ ] Establish the pnpm workspace.
- [ ] Configure Turborepo.
- [ ] Add the root package scripts.
- [ ] Add shared TypeScript configuration with strict settings.
- [ ] Add `.gitignore`.
- [ ] Add the foundational documentation files.
- [ ] Establish the initial license choice before public distribution.

**Exit condition:** a clean monorepo with documented architecture and working root-level commands.

### Phase 2 — Establish engineering infrastructure

- [ ] Configure Vitest.
- [ ] Configure ESLint.
- [ ] Configure Prettier.
- [ ] Configure TypeScript build and declaration generation.
- [ ] Establish consistent package scripts.
- [ ] Add a basic GitHub Actions workflow for install, lint, type-check, test, and build.
- [ ] Verify that the checks work locally from a clean install.

**Exit condition:** the repository can reliably check and build its code locally and in CI.

### Phase 3 — Create the first package skeletons

Create package scaffolding for the proposed package family as needed:

- [ ] `@nothingface1/core`
- [ ] `@nothingface1/result`
- [ ] `@nothingface1/types`
- [ ] `@nothingface1/async`
- [ ] `@nothingface1/immutable`
- [ ] `@nothingface1/validation`
- [ ] `@nothingface1/datetime`
- [ ] `@nothingface1/collections`
- [ ] `@nothingface1/utils`

For each package that is created:

- [ ] Define its responsibility.
- [ ] Define its public entry point.
- [ ] Configure package metadata and exports.
- [ ] Configure TypeScript build output and declarations.
- [ ] Add a minimal test setup.
- [ ] Add a concise package README or documentation section.
- [ ] Verify that the package builds and can be consumed as intended.

**Exit condition:** package boundaries and build conventions are proven with real, buildable packages.

### Phase 4 — Implement the first useful functionality

- [ ] Prioritize the foundational APIs with the highest leverage.
- [ ] Specify each API before implementation.
- [ ] Implement behavior in TypeScript.
- [ ] Add runtime checks where promised by the API.
- [ ] Add unit tests, edge-case tests, and failure-path tests.
- [ ] Add usage examples and API documentation.
- [ ] Verify generated package artifacts.

**Exit condition:** the first package(s) provide real, documented value and meet the project's standards.

### Phase 5 — Release readiness

- [ ] Configure Changesets.
- [ ] Establish unified versioning.
- [ ] Configure changelog/release workflow.
- [ ] Prepare the GitHub repository.
- [ ] Confirm package names and npm scope availability before publishing.
- [ ] Verify package metadata, exports, README content, and license.
- [ ] Test package installation from built artifacts.
- [ ] Configure npm publishing credentials and CI permissions securely.
- [ ] Make the first coordinated release only when the packages are genuinely ready.

**Exit condition:** a repeatable path from a reviewed local change to a GitHub release and coordinated npm publication.

---

## 11. Project roadmap

The roadmap is intentionally staged. Later phases depend on the quality and lessons of earlier phases.

<details>
<summary>Phase 1 — Foundation</summary>

- Establish the monorepo and package conventions.
- Lock down strict TypeScript and engineering standards.
- Create the documentation source of truth.
- Establish test, lint, format, build, and CI workflows.
- Prove package exports and declaration generation.

</details>

<details>
<summary>Phase 2 — Core ecosystem</summary>

- Implement the highest-value foundational packages.
- Develop consistent APIs and error-handling conventions.
- Add runtime validation where appropriate.
- Build strong tests and practical documentation.
- Release a coherent initial set rather than a large set of empty packages.

</details>

<details>
<summary>Phase 3 — Ecosystem expansion</summary>

- Expand package coverage based on actual developer needs.
- Improve interoperability between packages.
- Refine package boundaries based on real usage.
- Strengthen examples, guides, and API documentation.
- Gather feedback and use it to prioritize work.

</details>

<details>
<summary>Phase 4 — Developer toolchain</summary>

- Improve the integrated development experience.
- Add tooling that helps users inspect, validate, test, and understand BetterJS projects.
- Automate repetitive project workflows.
- Keep tools aligned with the ecosystem's public APIs and standards.

</details>

<details>
<summary>Phase 5 — Compiler exploration</summary>

- Research compiler architecture and implementation options.
- Identify concrete language or tooling problems worth solving.
- Prototype in an isolated experimental area.
- Evaluate interoperability with JavaScript and TypeScript.
- Keep experiments separate from stable package guarantees.

</details>

<details>
<summary>Phase 6 — Language exploration</summary>

- Formalize the language goals and design principles.
- Explore syntax, semantics, type behavior, and runtime model.
- Prototype only where there is a clear technical rationale.
- Document trade-offs and compatibility strategy.
- Do not promise a production language until the design and implementation justify it.

</details>

<details>
<summary>Phase 7 — Public ecosystem maturity</summary>

- Maintain reliable unified releases.
- Improve stability, migration guidance, and compatibility.
- Grow community contribution processes.
- Publish clear documentation and examples.
- Continue evolving the ecosystem based on real-world use.

</details>

---

## 12. Definition of quality

A BetterJS package should not be considered complete merely because its source code works on one machine.

A package is ready for a stable release when:

- Its purpose and scope are clear.
- Its public API is intentional and documented.
- Strict TypeScript checks pass.
- Runtime behavior matches the documented contract.
- Tests cover expected behavior and important edge cases.
- The package builds to usable JavaScript artifacts.
- Type declarations are generated and usable.
- Package exports work for consumers.
- Linting and formatting checks pass.
- Its dependencies and compatibility expectations are understood.
- It fits the unified release process.

The ecosystem is ready to grow when these standards are repeatable across packages.

---

## 13. Risks and guardrails

| Risk | Guardrail |
|---|---|
| Scope grows too quickly | Build the foundation and useful packages before compiler/language work |
| Too many tiny packages | Require a clear responsibility and meaningful public API for each package |
| `core` becomes a dumping ground | Keep shared foundations small and package boundaries deliberate |
| TypeScript is mistaken for runtime validation | Implement runtime validation explicitly where promised |
| Inconsistent package APIs | Maintain shared standards and review conventions across packages |
| Tooling becomes fragile | Pin versions, use lockfiles, and verify clean installs and CI |
| Releases become difficult to coordinate | Use one version/release policy and Changesets |
| Future language work destabilizes packages | Isolate compiler and language experiments from stable APIs |

---

## 14. What is deliberately not part of the first milestone

The initial milestone is not:

- A brand-new programming language.
- A production compiler.
- A complete replacement for JavaScript or TypeScript.
- A promise to ship every proposed package immediately.
- A collection of untested convenience functions.
- An npm release before package quality and release automation are ready.

Those ideas may fit the long-term ambition, but the first job is to build a solid ecosystem foundation.

---

## 15. Immediate next actions

The next practical sequence is:

1. Inspect the Omarchy development environment without changing it.
2. Confirm the local repository path and whether it already exists.
3. Initialize or inspect `~/Projects/betterjs/`.
4. Create the pnpm/Turborepo workspace and strict TypeScript foundation.
5. Write the seven foundational project documents.
6. Configure Vitest, ESLint, Prettier, TypeDoc, Changesets, and GitHub Actions in a sensible order.
7. Implement and validate the first real package before scaling the package family.
8. Connect GitHub after the local repository and checks are in good shape.
9. Prepare npm publishing only when the first coordinated release is ready.

---

## 16. Decision log

### Approved

- [x] Ecosystem-plus project direction.
- [x] Both ecosystem/toolchain and eventual language ambitions.
- [x] TypeScript implementation.
- [x] Strict-by-default approach.
- [x] Unified release strategy.
- [x] Local-first development on Omarchy.
- [x] Intended progression from local Git to GitHub and npm.

### Proposed implementation choices to verify during setup

- [ ] pnpm workspace monorepo.
- [ ] Turborepo task orchestration.
- [ ] Node.js development runtime.
- [ ] Vitest.
- [ ] ESLint.
- [ ] Prettier.
- [ ] TypeDoc.
- [ ] Changesets.
- [ ] GitHub Actions.
- [ ] Exact initial package list and package boundaries.
- [ ] License selection.
- [ ] Exact release automation and npm publishing permissions.

This distinction matters: the direction and core architectural decisions are approved; implementation details marked for verification should be confirmed against the actual repository and current tool versions before they are treated as immutable.

---

## 17. Closing statement

BetterJS is being built as a serious, long-term developer ecosystem: TypeScript-first, strict by default, cohesive in design, and unified in its release process.

The strategy is deliberately practical:

**Build the foundation. Ship genuinely useful packages. Grow the toolchain. Explore the compiler. Earn the right to build the language.**

That is the path from a local repository on Omarchy to a credible, maintainable project published on GitHub and npm.

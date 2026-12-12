# Changesets

This directory holds release intent. Run `pnpm changeset` to record a change:
pick the affected packages, whether it is a patch, minor or major bump, and
write a short summary that becomes the changelog entry.

- `pnpm changeset` records a change.
- `pnpm version-packages` applies pending changesets: bumps versions and
  updates changelogs.
- `pnpm release` builds and publishes every package whose version is new.

Pull requests that change a package's behavior should include a changeset.

---
name: releasing-kit-packages
description: Use when a change touches packages/ui-kit or packages/tokens and needs a changeset, when choosing major, minor or patch, when the api-report, package or bundle-size job fails, when deprecating or promoting a component's lifecycle, when upgrading Nuxt UI, or when an app needs to try an unreleased component.
---

# Releasing ui-kit and ui-tokens

Published to GitHub Packages as `@brewflocktechnologies-ui/ui-kit` and `@brewflocktechnologies-ui/ui-tokens`, with Changesets. Apps install them from the registry and pin versions, so the public API is a contract.

## Every pull request that changes a published package

1. **Changeset:** `pnpm changeset`, naming the package and the bump.

   | Change                                                                              | Bump  |
   | ----------------------------------------------------------------------------------- | ----- |
   | Component, prop, event, slot or token removed or renamed; default behaviour changed | major |
   | New component, prop or token; a Nuxt UI upgrade                                     | minor |
   | Fix, or a visual tweak inside the existing design                                   | patch |

2. **API report:** `pnpm build`, then `pnpm api:report`, and commit the change under `api/`. `pnpm api:check` fails in CI when the report is stale, and a removed or changed export without a `major` changeset fails the breaking check.
3. **Package shape and size**, when exports, entry points or dependencies change:

   ```powershell
   pnpm check:packages   # publint and are-the-types-wrong
   pnpm size             # whole kit under 60 kB gzip, PButton alone under 2 kB
   pnpm pack:consumer    # installs the packed tarballs in a clean app and runs it
   ```

Changes only to `apps/storybook` or `apps/playground` need no changeset.

## Lifecycle

`proposed`, `alpha`, `beta`, `stable`, `deprecated`, removed. The value lives in `packages/ui-kit/src/components.meta.json`, the stories tag `lifecycle:<stage>` and the `**Lifecycle:**` line of the usage page; `pnpm docs:gate` requires all three to agree. Promotion rules: `docs/governance.md`.

Deprecating (never delete directly):

1. Set `lifecycle: "deprecated"` and `replacedBy` in `components.meta.json`; update the tag and the usage page.
2. Call `deprecate('PName', 'PReplacement')` in the component.
3. Write the migration in `docs/migration.md`.
4. Keep it one minor release and 30 days. Remove only in the next major.

## Upgrading Nuxt UI

The peer range is `@nuxt/ui ^4.13.0`. An upgrade lands only after the parity and visual gates pass against the new version, and `pack:consumer` passes with both the minimum and the latest. Record what was verified in `docs/verified-versions.md`. Do not widen the range to a new major without that evidence.

## Canary

Label the pull request `canary`: `canary.yml` publishes `x.y.z-canary.<sha>` under the `canary` tag. An app may try it, but must be on a published version before it ships.

## Never

- Publish from a machine (`pnpm release`, `changeset publish`) or run `pnpm version-packages` by hand. The release workflow opens "Version packages", and merging it publishes.
- Put a registry token in the repository. The repo `.npmrc` holds only the registry line; the token belongs in the user's `~/.npmrc`.
- Edit `CHANGELOG.md` by hand.

Details: `docs/release-process.md`.

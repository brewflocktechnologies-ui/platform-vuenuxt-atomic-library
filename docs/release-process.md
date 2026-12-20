# Release process

Releases use Changesets and publish to GitHub Packages with the workflow's own token (see "First release" below).

## Versioning

| Change                                                                                      | Bump  |
| ------------------------------------------------------------------------------------------- | ----- |
| A component, prop, event, slot or token is removed or renamed, or default behaviour changes | major |
| A new component, prop or token                                                              | minor |
| A fix, or a visual tweak inside the existing design                                         | patch |
| A Nuxt UI upgrade (after the parity and visual tests pass against it)                       | minor |

Five packages are published: `ui-tokens`, `ui-kit`, `eslint-plugin-ds`, `theme-engine` and `nuxt-theme`. Each is versioned by the changesets that name it. Every pull request that changes a published package has a changeset (`pnpm changeset`). The `api-report` job fails when the public API changes without the API reports being updated, so a change cannot slip in unseen.

## The packages

| Package                                      | What it is                                                                         | Built and attested            | Bill of materials |
| -------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------- | ----------------- |
| `@brewflocktechnologies-ui/ui-tokens`        | Design tokens and their outputs                                                    | yes                           | yes               |
| `@brewflocktechnologies-ui/ui-kit`           | The components, composables and the theme runtime                                  | yes                           | yes               |
| `@brewflocktechnologies-ui/eslint-plugin-ds` | The guardrail rules                                                                | no (not in the attested list) | yes               |
| `@brewflocktechnologies-ui/theme-engine`     | Validate, compile, publish and roll back tenant themes; the `theme-engine` command | yes                           | yes               |
| `@brewflocktechnologies-ui/nuxt-theme`       | The Nuxt module that serves a tenant's theme                                       | yes                           | yes               |

`pnpm check:packages` runs `publint` and `attw` on each package. `theme-engine` and `nuxt-theme` are new and are at `0.0.0` until their first release. `docs/theming-release.md` is the record of that release: versions, what is deprecated, and when the theming capability may be called 1.0.

The apps `playground`, `storybook` and `nuxt-fixture` are never published (`.changeset/config.json` ignores them).

## Deprecation

1. Set `lifecycle` to `deprecated` and `replacedBy` in `components.meta.json`. Update the stories tag, the usage page and its `Lifecycle` line (the docs gate checks them).
2. In the component, call `deprecate('PName', 'PReplacement')`. It warns once in development only.
3. The ESLint rule `ds/deprecated` now flags every use in an app, with the replacement (it reads `components.json` from the kit). A deprecated function (not a component) is added to the list in `packages/eslint-plugin/src/rules/deprecated.js`. The seed-based theme functions were deprecated this way (`docs/migration-theme-v2.md`).
4. Write the migration in `docs/migration.md`, and in the release notes.
5. Keep it for at least one minor release and 30 days. Remove it only in the next major.

## Release notes

Changesets writes `CHANGELOG.md`. For each minor or major, add to the release a short note using this template, with before and after screenshots from Storybook:

```md
## What changed

One sentence per change, in plain words.

## Before and after

| Before       | After        |
| ------------ | ------------ |
| (screenshot) | (screenshot) |

## What you need to do

Steps, or "Nothing".
```

## Cutting a release

1. Merge pull requests with their changesets. The release workflow opens "Version packages".
2. The accessibility champion completes `docs/accessibility-release-checklist.md` (the screen-reader pass, the Theme review tab and the tenant matrix) and records it on the pull request.
3. If the release changes any visual baseline in `apps/storybook/tests/__screenshots__`, the design lead approves the changed images in the pull request. CODEOWNERS names the design lead (Madhusudan) for `**/__screenshots__/`. "Require review from Code Owners" is not turned on, because one person holds both roles and cannot approve their own pull request, so the approval is a person reading the pull request and is not enforced (`docs/governance.md`).
4. Merge "Version packages". The workflow publishes to GitHub Packages (`https://npm.pkg.github.com`) and, when it published something:
   - makes a software bill of materials for each published package (`node scripts/sbom.mjs --out sbom`, CycloneDX);
   - attests the built files of `ui-tokens`, `ui-kit`, `theme-engine` and `nuxt-theme` and the bills of materials (`actions/attest-build-provenance`);
   - attaches each bill of materials to its release.
5. Renovate opens one pull request per release in each app. The app's end-to-end and visual tests run before merge.

### Checks that belong to a release

- **Rollback drill, each quarter.** `node scripts/rollback-drill.mjs --write`, and commit the record in `docs/drills/`. It must pass in under 5 minutes. Run it also after a change to the store or the pointer code. The last record is `docs/drills/rollback-2026-12-19.md`. It is on the monthly review list (`docs/monthly-review.md`).
- **Evaluation on every prompt change.** A change to a prompt in `packages/theme-engine/prompts/`, or to the model or the tools an agent uses, re-runs the evaluation of AI-assisted mapping (`docs/ai-eval.md`) and writes the result in that file. The repository checks the reference agent in its tests. The platform's own agent is evaluated on the platform, and that is not set up.
- **Coverage and size.** The theme engine keeps its coverage threshold (90%). `pnpm size` keeps each package within its limit. Neither limit is raised to make a release pass.
- **Supply chain.** The `vulnerabilities`, `licences`, `sbom` and `secrets` jobs are green. The open licence items are in `docs/supply-chain.md`.

Canary builds: label a pull request `canary` and `canary.yml` publishes `x.y.z-canary.<sha>` under the `canary` tag, so an app can try an `alpha` component before the next release. An app must be on a published version, not a canary, before it ships.

## First release

`ui-kit`, `ui-tokens` and `eslint-plugin-ds` have been released (their changelogs record it). The workflows publish with the built-in `GITHUB_TOKEN`; apps need a token with `read:packages` (`docs/consuming.md`).

The 32 tenant-matrix baselines in `apps/storybook/tests/__screenshots__` were approved by the design lead (Madhusudan) on 2026-12-20. Baselines are made on Linux (the `update-visual` workflow). A change to any of them needs the design lead's approval again.

`theme-engine` 0.1.0, `nuxt-theme` 0.1.0, `ui-tokens` 0.2.0, `ui-kit` 0.3.0 and `eslint-plugin-ds` 0.2.0 were published on 2026-12-20 by the Release workflow (commit `317a5b6`). The software bills of materials were made and the build was attested. The workflow's last step, which attaches the bills to a GitHub release, failed ("release not found"): `changeset publish` tags only on the runner, and nothing pushed the tags or made the releases. The five releases were made by hand with the bills attached, and the workflow now pushes the tag and makes the release itself. The record is `docs/theming-release.md`.

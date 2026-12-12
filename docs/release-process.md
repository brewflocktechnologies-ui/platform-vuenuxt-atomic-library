# Release process

Releases use Changesets. Nothing is published until a registry token exists (see "First release" below).

## Versioning

| Change                                                                                      | Bump  |
| ------------------------------------------------------------------------------------------- | ----- |
| A component, prop, event, slot or token is removed or renamed, or default behaviour changes | major |
| A new component, prop or token                                                              | minor |
| A fix, or a visual tweak inside the existing design                                         | patch |
| A Nuxt UI upgrade (after the parity and visual tests pass against it)                       | minor |

`ui-kit` and `ui-tokens` are versioned together by the changesets that name them. Every pull request that changes a published package has a changeset (`pnpm changeset`). The `api-report` job fails when the public API changes without the API reports being updated, so a change cannot slip in unseen.

## Deprecation

1. Set `lifecycle` to `deprecated` and `replacedBy` in `components.meta.json`. Update the stories tag, the usage page and its `Lifecycle` line (the docs gate checks them).
2. In the component, call `deprecate('PName', 'PReplacement')`. It warns once in development only.
3. The ESLint rule `ds/deprecated` now flags every use in an app, with the replacement (it reads `components.json` from the kit).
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
2. The accessibility champion completes `docs/accessibility-release-checklist.md` (the screen-reader pass) and records it on the pull request.
3. Merge "Version packages". The workflow publishes to GitHub Packages (`https://npm.pkg.github.com`) and attests the build.
4. Renovate opens one pull request per release in each app. The app's end-to-end and visual tests run before merge.

Canary builds: label a pull request `canary` and `canary.yml` publishes `x.y.z-canary.<sha>` under the `canary` tag, so an app can try an `alpha` component before the next release. An app must be on a published version, not a canary, before it ships.

## First release

Not done yet. Needed: the repository's package settings allowing the workflow to publish to GitHub Packages for the `@brewflocktechnologies-ui` scope (the workflows use the built-in `GITHUB_TOKEN`; apps need a token with `read:packages`, see `docs/consuming.md`), and the Linux visual baselines made once with the `update-visual` workflow. `.changeset/release-1-candidate.md` makes the first release a minor of both packages.

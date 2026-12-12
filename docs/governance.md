# Governance

The design system has named roles instead of a team. Until the roles are named in `.github/CODEOWNERS`, the repository admin acts as owner.

## Roles

| Role                   | Who                                  | Responsibility                                                                                                                        | Time                    |
| ---------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Design system owner    | One developer (decision C3)          | Final call on API, tokens and patterns. Reviews every pull request that touches `packages/**`. Runs the monthly review                | About 20%               |
| Design lead            | A designer or the product owner (C3) | Principles and visual quality. Approves visual baselines (`__screenshots__`), patterns and the presence and connection colour mapping | About 10%               |
| Contributors           | All developers and AI agents         | Proposals, components, fixes and stories                                                                                              | As needed               |
| Accessibility champion | Rotates each release                 | The manual screen-reader pass (`docs/accessibility-release-checklist.md`). Triages `a11y` issues                                      | A few hours per release |

**Open:** the owner and the design lead are not named yet. Fill in `.github/CODEOWNERS` (the rules are written and commented out, because GitHub ignores a file with unknown owners), then turn on "Require review from Code Owners".

## How things change

| Change                        | Where it starts            | Who decides                          | How it lands                                                                  |
| ----------------------------- | -------------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| New component                 | `component-proposal` issue | Owner, with the design lead          | Built in the kit as `alpha` (`docs/component-checklist.md`)                   |
| New or changed token          | `token-change` issue       | Owner and design lead                | Pull request on `packages/tokens/src`. Contrast checks run                    |
| Guardrail exception           | `ds-exception` issue       | Owner                                | A comment `ds-exception: #<issue> <reason>` in the code. 10 at most in an app |
| Contrast waiver               | The contrast audit         | Owner and design lead (`approvedBy`) | `packages/tokens/src/a11y-waivers.json` and `docs/contrast-audit.md`          |
| Removing a component or token | `deprecation` issue        | Owner                                | `docs/release-process.md`, deprecation first                                  |

An app never styles around the kit. If a screen needs something the kit lacks, open a proposal and consume the canary build of the `alpha` component.

## Lifecycle

`proposed` -> `alpha` -> `beta` -> `stable` -> `deprecated` -> removed. The value lives in `components.meta.json`, shows in Storybook (sidebar and usage page), and is shipped in `components.json`. The docs gate keeps all of them equal.

| Stage        | Meaning                              | Promote when                                                                         |
| ------------ | ------------------------------------ | ------------------------------------------------------------------------------------ |
| `proposed`   | Agreed in an issue, not built        | The owner accepts the proposal                                                       |
| `alpha`      | Built, the API may change in a minor | It passes the component checklist                                                    |
| `beta`       | The API is settled, used in one app  | One real screen uses it and its tests and checks are green in CI                     |
| `stable`     | The API changes only in a major      | Used by an app for one full release, accessibility pass recorded, baselines approved |
| `deprecated` | Still works, warns in development    | A replacement exists and is named in `replacedBy`                                    |

## Monthly review

Thirty minutes, once a month. The agenda is `docs/monthly-review.md`. The `Monthly metrics` workflow opens an issue with the numbers on the first of each month.

## Labels

`.github/labels.yml` lists the labels the process uses (`token-drift`, `a11y`, `tokens`, `component-proposal`, `ds-exception`, `deprecation`, `governance`). Create them once in the repository settings, or with `gh label create <name> --color <color> --description <text>` for each entry.

# Governance

The design system has named roles instead of a team. Until the roles are named in `.github/CODEOWNERS`, the repository admin acts as owner.

## Roles

| Role                   | Who                          | Responsibility                                                                                                                        | Time                    |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Design system owner    | Madhusudan (decision C3)     | Final call on API, tokens and patterns. Reviews every pull request that touches `packages/**`. Runs the monthly review                | About 20%               |
| Design lead            | Madhusudan (C3)              | Principles and visual quality. Approves visual baselines (`__screenshots__`), patterns and the presence and connection colour mapping | About 10%               |
| Contributors           | All developers and AI agents | Proposals, components, fixes and stories                                                                                              | As needed               |
| Accessibility champion | Rotates each release         | The manual screen-reader pass (`docs/accessibility-release-checklist.md`). Triages `a11y` issues                                      | A few hours per release |

**Named:** Madhusudan holds both the design system owner and the design lead roles. `.github/CODEOWNERS` lists their GitHub account. While one person holds both roles, "Require review from Code Owners" cannot be turned on for their own pull requests (nobody else can approve), so the owner's review of a pull request that touches `packages/**` is by reading it, and a second reviewer is needed if the owner and the design lead become two people.

## Owners and approval roles for tenant themes

Publishing a tenant's theme changes what that tenant's users see. The theme engine enforces who may do what (`packages/theme-engine/src/roles.json`). The service that holds the people must use the same table, by importing `authorize` from the engine. This repository has the table and the checks. It does not hold the people.

| Role         | May do                                                                                                      | Named |
| ------------ | ----------------------------------------------------------------------------------------------------------- | ----- |
| `submitter`  | Store a package (`put`), parse it, policy-check it, preview it                                              | no    |
| `mapper`     | Store a package, confirm or reject each mapping, policy-check and preview it                                | no    |
| `approver`   | Preview a revision, approve it, mark it deprecated, read the audit log                                      | no    |
| `publisher`  | Publish an approved revision, monitor it, mark it deprecated, roll back, run the health check, read the log | no    |
| `rollbacker` | Roll back, run the health check, read the audit log                                                         | no    |
| `auditor`    | Run the health check, read the audit log                                                                    | no    |

- A tenant can be marked **high risk**. For a high risk tenant the person who submitted a revision may not approve it, and the person who approved it may not publish it. Which tenants are high risk is not decided.
- An AI agent holds no role that approves or publishes. It can write one suggestion file and read the package. `docs/ai-operations.md` has the permission table.
- `publish` refuses a revision that was not approved as that exact revision.
- Every put, publish, rollback and check is recorded in the audit log, refusals included.

Owners of the parts. The design system owner is Madhusudan. **The other areas are not named yet.** Until they are, the repository admin acts as owner, as above, and the gaps are real:

| Area                                                               | Owner                                                                                                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `theme-engine` and the theme contract (`docs/rfc/`)                | Design system owner (Madhusudan)                                                                            |
| `nuxt-theme` and `apps/nuxt-fixture`                               | Design system owner (Madhusudan)                                                                            |
| Approval of tenant themes, and how long it may take                | To be named. No time target is set                                                                          |
| Alerts from theme events, and the dashboard of real-reader metrics | To be named                                                                                                 |
| On call for a theme problem, and the review of the runbook         | Madhusudan, as the interim holder (named 2026-12-20). Out of hours there is no rota yet, so no one is paged |
| Legal review of font licences                                      | To be named                                                                                                 |
| Prompts and the evaluation set for AI-assisted mapping             | Design system owner (Madhusudan). Every change to a prompt runs the evaluation (`docs/ai-eval.md`)          |

The theme contract (`docs/rfc/theme-contract-v1.md`) was approved on 2026-12-20 by the owner and the design lead (Madhusudan). A tenant asks for something outside it through an RFC, not a pull request with CSS.

## How things change

| Change                           | Where it starts            | Who decides                          | How it lands                                                                  |
| -------------------------------- | -------------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| New component                    | `component-proposal` issue | Owner, with the design lead          | Built in the kit as `alpha` (`docs/component-checklist.md`)                   |
| New or changed token             | `token-change` issue       | Owner and design lead                | Pull request on `packages/tokens/src`. Contrast checks run                    |
| Guardrail exception              | `ds-exception` issue       | Owner                                | A comment `ds-exception: #<issue> <reason>` in the code. 10 at most in an app |
| Contrast waiver                  | The contrast audit         | Owner and design lead (`approvedBy`) | `packages/tokens/src/a11y-waivers.json` and `docs/contrast-audit.md`          |
| Removing a component or token    | `deprecation` issue        | Owner                                | `docs/release-process.md`, deprecation first                                  |
| Change to the theme contract     | An RFC in `docs/rfc/`      | Owner and design lead                | Pull request on `packages/theme-engine`, a new contract version if it breaks  |
| Turning on stage B theming       | An RFC                     | Owner and design lead                | A policy change, not a tenant setting                                         |
| Changing the 10 degree hue guard | An RFC                     | Owner and design lead                | Changed once: info is exempt so blue brands pass. No tenant can override it   |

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

# Quality gates

Every gate is a job in `.github/workflows/pr.yml`. Branch protection requires all of them. `pnpm check:gates` reads `docs/quality-gates.json` and fails when a gate has no job, when the job is disabled, when it does not run the named command, or when a job exists that no gate explains. The thresholds live in code (tests, configs and scripts), not in this page.

| Gate                                                                                                        | Threshold                                                                                       | CI job              |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------- |
| Lint, guardrail rules and exception budget                                                                  | Zero errors, including the `ds/*` rules                                                         | `lint`              |
| Formatting                                                                                                  | Prettier clean                                                                                  | `lint`              |
| Exceptions stay under 10                                                                                    | 10 or fewer `ds-exception` comments                                                             | `lint`              |
| Types                                                                                                       | Zero TypeScript errors                                                                          | `typecheck`         |
| Unit and component tests                                                                                    | All pass                                                                                        | `test`              |
| Code coverage does not fall below the recorded baseline                                                     | Statements and branches at or above `docs/coverage-baseline.md`                                 | `test`              |
| Build                                                                                                       | Every package builds                                                                            | `build`             |
| Tokens validate, build and match Tailwind                                                                   | Valid DTCG, light and dark present, palette equals Tailwind's                                   | `tokens`            |
| Every story renders                                                                                         | No story throws or logs an error                                                                | `stories`           |
| Accessibility (axe) on every story                                                                          | Zero serious or critical issues                                                                 | `a11y`              |
| Pixel parity with Nuxt UI                                                                                   | Zero differing pixels, light and dark                                                           | `parity`            |
| Visual regression                                                                                           | No unapproved difference                                                                        | `visual`            |
| Target size, principles, performance, theme, docs pages                                                     | 24 x 24 px targets, principles, list budgets, theme switch, 60 pages open                       | `browser-checks`    |
| Tenant palettes meet contrast                                                                               | 4.5:1 text and 3:1 interface parts, or a recorded waiver                                        | `contrast`          |
| Contrast measured in the rendered page                                                                      | Same thresholds, measured in the browser                                                        | `contrast-rendered` |
| Package exports and types are correct                                                                       | publint and are-the-types-wrong clean                                                           | `package`           |
| Bundle size budget                                                                                          | The whole kit under 60 kB gzip (Vue and Nuxt UI excluded)                                       | `bundle-size`       |
| Public API changes are reviewed                                                                             | `api/*.api.json` matches the source. A breaking change needs a major bump                       | `api-report`        |
| Installs and runs in a clean app (Nuxt UI minimum and latest)                                               | Packed tarballs install, build and pass the keyboard-only inbox test                            | `pack-playground`   |
| Each request gets one tenant's theme, in one process and in four, under load and under failure              | 1,000 interleaved requests, three seeds, spoofed inputs ignored, broken revisions fall back     | `nuxt-isolation`    |
| Server-rendered theme: no flash, no hydration warning, overlays, fonts and a strict Content-Security-Policy | The first response is themed, no hydration warning, no policy violation, tenant text is escaped | `nuxt-browser`      |
| Documentation, lifecycle and parity story per component                                                     | Usage page, lifecycle tag, stories, test and (wrappers) a parity story                          | `docs`              |
| Apps built only from the kit (adoption report)                                                              | At least 95% kit components, zero guardrail violations                                          | `docs`              |
| Every gate above traces to a job                                                                            | `pnpm check:gates` passes                                                                       | `docs`              |

## Branch protection

Mark every job above as a required status check on `main` (a repository setting, done once by a repository admin), and turn on "Require review from Code Owners" once `.github/CODEOWNERS` has real owners (see `docs/governance.md`).

## Spot check

When the checks are first made required, open a throwaway pull request for each gate that breaks only that gate (for example a raw `bg-red-500`, a story that throws, a 1 px shift in a wrapper) and confirm the pull request is blocked. Delete the branches afterwards.

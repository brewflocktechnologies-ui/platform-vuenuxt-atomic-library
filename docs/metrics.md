# Metrics

The `Monthly metrics` workflow (first of each month, or run it by hand) opens the review issue with these numbers. Run `node scripts/metrics.mjs` for the same data as JSON. All targets are "by the tenant test".

| Metric                                          | Target                | How it is measured                                                                                                     | Now                                      |
| ----------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Share of an app's UI built from kit components  | 95% or more           | `ds-report`: parses the app's templates and counts `P*` kit components against raw `U*` components and native elements | 100% in the demo. Dashboard not measured |
| Open `ds-exception` comments in an app          | 10 or fewer           | `pnpm ds:exceptions` (fails above 10)                                                                                  | 0                                        |
| Hard-coded colours or palette classes in an app | 0                     | `ds/no-hardcoded-color` and `ds/no-palette-classes` violations, in `ds-report`                                         | 0 in the demo                            |
| Kit components at `stable`                      | 80% of the components | Lifecycle in `components.meta.json` (also in `components.json`)                                                        | 0 of 47 (all `beta`)                     |
| Serious or critical accessibility issues open   | 0                     | Open issues labelled `a11y`                                                                                            | None filed                               |
| Median time from proposal to `beta`             | Under 5 working days  | Issue dates: label `component-proposal` to the pull request that sets `beta`                                           | Not measured yet                         |
| Token drift between repository and design tool  | 0 open                | Open issues labelled `token-drift`                                                                                     | No export yet                            |

Also reported: unapproved contrast waivers (`approvedBy: null`), which should reach 0 before the tenant test.

## ds-report

```sh
pnpm exec ds-report src                          # human-readable
pnpm exec ds-report src --json                   # for dashboards
pnpm exec ds-report src --min-share 95 --max-exceptions 10   # the CI form: exits 1 when a threshold is missed
```

It exits 1 on a share below the minimum, any guardrail violation, or too many exceptions. In this repository `pnpm ds:report` checks the demo app, and the `docs` job runs it.

Keep thresholds in code, not in this page. A number nobody checks becomes noise.

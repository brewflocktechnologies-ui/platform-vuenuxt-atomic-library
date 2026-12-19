# Coverage baseline

Measured on 2026-12-19 with `pnpm test:coverage` (Vitest, V8 provider). The thresholds in each package's `vitest.config.*` are the figures below, rounded down. **A threshold may go up, never down.** CI runs `pnpm test:coverage` in the `test` job.

| Package                                      | Statements | Branches | Threshold set at |
| -------------------------------------------- | ---------- | -------- | ---------------- |
| `@brewflocktechnologies-ui/ui-tokens`        | 82.82%     | 84.76%   | 81 / 81          |
| `@brewflocktechnologies-ui/ui-kit`           | 94.70%     | 88.65%   | 94 / 88          |
| `@brewflocktechnologies-ui/eslint-plugin-ds` | 97.27%     | 89.18%   | 97 / 87          |
| `@brewflocktechnologies-ui/theme-engine`     | 98.22%     | 93.52%   | 90 / 90          |
| `@brewflocktechnologies-ui/nuxt-theme`       | 97.81%     | 93.28%   | 90 / 90          |

Folders held to a higher floor than their package:

| Folder                         | Threshold | Why                                                  |
| ------------------------------ | --------- | ---------------------------------------------------- |
| `packages/tokens/src/contrast` | 90 / 90   | The contrast maths decides whether a tenant may ship |
| `packages/tokens/src/theme`    | 90 / 90   | The tenant palette rules                             |

`src/runtime/**` in `nuxt-theme` runs inside Nuxt and Nitro and is not counted. The fixture app's isolation, browser and security specs cover it in a real server.

## How the floor is kept

`docs/coverage-baseline.json` holds the lowest threshold each package and folder may have. `pnpm coverage:check` (run in the `test` job, which prints a table in the job summary) fails when a `vitest.config` threshold is below it. To raise a threshold, change both the config and the JSON. To lower one is not allowed.

## Known low spots

| File                                 | Statements | Why                                                                                                 |
| ------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------- |
| `packages/tokens/build/theme.ts`     | 19%        | Build-time palette verdict code. Its pure parts now live in `src/contrast/` and `src/theme/` at 90% |
| `packages/tokens/build/contrast.ts`  | 97%        | Fine                                                                                                |
| `packages/tokens/src/theme/index.ts` | 100%       | Fine                                                                                                |

## What the numbers do and do not mean

Statement coverage is not state coverage. The docs gate still requires a story for every public variant, and the accessibility, parity and visual gates still run on every story. Coverage only guards against logic that no test touches.

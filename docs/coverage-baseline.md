# Coverage baseline

Measured on 2026-12-19 with `pnpm test:coverage` (Vitest, V8 provider) on `main` at `bc7faf3`. The thresholds in each package's `vitest.config.*` are the figures below, rounded down. **A threshold may go up, never down.** CI runs `pnpm test:coverage` in the `test` job.

| Package                                      | Statements | Branches | Threshold set at |
| -------------------------------------------- | ---------- | -------- | ---------------- |
| `@brewflocktechnologies-ui/ui-tokens`        | 81.22%     | 81.56%   | 81 / 81          |
| `@brewflocktechnologies-ui/ui-kit`           | 94.19%     | 88.38%   | 94 / 88          |
| `@brewflocktechnologies-ui/eslint-plugin-ds` | 97.58%     | 87.23%   | 97 / 87          |

New logic packages start higher: `theme-engine` must reach 90% statements and branches from its first real commit (Plan 2, Step 02).

## Known low spots

| File                                 | Statements | Why                                                                                                     |
| ------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------- |
| `packages/tokens/build/theme.ts`     | 19%        | Build-time palette verdict code. Step 02 moves its pure parts to `src/contrast/` and brings them to 90% |
| `packages/tokens/build/contrast.ts`  | 97%        | Fine                                                                                                    |
| `packages/tokens/src/theme/index.ts` | 100%       | Fine                                                                                                    |

## What the numbers do and do not mean

Statement coverage is not state coverage. The docs gate still requires a story for every public variant, and the accessibility, parity and visual gates still run on every story. Coverage only guards against logic that no test touches.

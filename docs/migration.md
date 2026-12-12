# Migration

Use this page to move an app's screens onto the kit, and to track removals.

## Moving an app to the kit

1. Install and wire the kit with `docs/consuming.md`.
2. Add `@brewflocktechnologies-ui/eslint-plugin-ds` with `configs.app`. Start in warning mode for existing code and keep a burn-down list below. New files must be clean from day one.
3. Run `pnpm exec ds-report src` to take the baseline: the share of UI built from kit components, raw Nuxt UI, native elements, guardrail violations, hard-coded colours and exceptions. Record the number and the date below, so the trend is clear.
4. Replace parts with kit components in the order the table below gives. Use `components.json` to choose, or ask an AI agent to read it.
5. Anything missing: open a `component-proposal` issue. Do not style around the kit.
6. When the report reads 95% or more with zero violations, switch the lint rules to errors and make `ds-report` a required check (`ds-report --min-share 95 --max-exceptions 10`).

## Baseline

| Date        | App                                             | Kit share | Violations | Exceptions | Note                                      |
| ----------- | ----------------------------------------------- | --------- | ---------- | ---------- | ----------------------------------------- |
| 2026-12-12  | `apps/playground` (the demo in this repository) | 100%      | 0          | 0          | Built only from the kit                   |
| (not taken) | `platform-dashboard`                            |           |            |            | Take it before the first kit pull request |

## Screens to migrate

| Screen                                       | Owner | Kit components that replace it | Status |
| -------------------------------------------- | ----- | ------------------------------ | ------ |
| (list the `platform-dashboard` screens here) |       |                                |        |

## Removals

Template for a deprecation or removal. Copy it into the release notes.

```md
### POldName is deprecated, use PNewName

**Removed in:** the next major (earliest: <date>, at least one minor and 30 days after this release)

**Before**

<POldName ... />

**After**

<PNewName ... />

**Notes:** what is different (props renamed, events, slots).
```

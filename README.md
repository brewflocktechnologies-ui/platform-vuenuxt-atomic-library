# Platform UI

Design tokens and a Vue component library that wraps [Nuxt UI](https://ui.nuxt.com) v4. Every component looks exactly like its Nuxt UI counterpart in light and dark mode.

| Package                                      | Purpose                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `@brewflocktechnologies-ui/ui-tokens`        | DTCG design tokens and generated CSS, Tailwind, Nuxt UI and TypeScript outputs                                           |
| `@brewflocktechnologies-ui/ui-kit`           | Vue components (`P*` prefix): atoms, molecules, organisms, templates, and `PThemeProvider` for a tenant's theme          |
| `@brewflocktechnologies-ui/eslint-plugin-ds` | The guardrail rules and the `ds-report` adoption report                                                                  |
| `@brewflocktechnologies-ui/theme-engine`     | Validates and compiles a tenant's theme, publishes and rolls it back. Has the `theme-engine` command (not published yet) |
| `@brewflocktechnologies-ui/nuxt-theme`       | The Nuxt module that serves each request's tenant theme (not published yet)                                              |

Apps in this repository: `apps/storybook` (the docs site and the browser tests), `apps/playground` (the component showcase and the theme review screen) and `apps/nuxt-fixture` (a Nuxt app that tests the module). None is published.

## Theming

A tenant sends a small package (colour, radius, font, density, logo, icons). The engine checks it, including contrast in light and dark mode, and compiles it to an artefact. A person approves it. The app shows it with the Nuxt module or `PThemeProvider`.

- Tenant designers: [docs/tenant-onboarding.md](docs/tenant-onboarding.md)
- A Nuxt app: [docs/theming-nuxt.md](docs/theming-nuxt.md). A plain Vue app: [docs/theming-vue.md](docs/theming-vue.md)
- Moving off `applyTenantTheme`: [docs/migration-theme-v2.md](docs/migration-theme-v2.md)
- Publishing, rolling back and the runbook: [docs/theme-operations.md](docs/theme-operations.md)

## Commands

| Command                                                         | What it does                                                                                                                           |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                                                  | Install the workspace (Node 22, pnpm 10)                                                                                               |
| `pnpm lint` / `pnpm typecheck` / `pnpm test`                    | Quality checks                                                                                                                         |
| `pnpm test:coverage`                                            | Tests with coverage (the engine must keep 90%)                                                                                         |
| `pnpm build`                                                    | Build every package                                                                                                                    |
| `pnpm storybook`                                                | Storybook                                                                                                                              |
| `pnpm dev`                                                      | Playground app                                                                                                                         |
| `pnpm generate atoms Tooltip`                                   | Scaffold a component                                                                                                                   |
| `node packages/theme-engine/bin/theme-engine.js validate <dir>` | Check a tenant package (also `compile`, `report`, `put`, `publish`, `rollback`, `check`, `audit`). Once published it is `theme-engine` |
| `pnpm changeset`                                                | Record a release note                                                                                                                  |

## Registry access

Packages publish to GitHub Packages. Add `//npm.pkg.github.com/:_authToken=<token>` (a token with `read:packages`) to your user-level `~/.npmrc`. CI writes the same line from `GITHUB_TOKEN`. The repo `.npmrc` holds only the registry line, because an unset `${VAR}` makes pnpm warn on every command.

## Plan

The implementation plan is in [plan/README.md](plan/README.md). Contributing rules are in [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

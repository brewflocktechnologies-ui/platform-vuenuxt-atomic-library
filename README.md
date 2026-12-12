# Platform UI

Design tokens and a Vue component library that wraps [Nuxt UI](https://ui.nuxt.com) v4. Every component looks exactly like its Nuxt UI counterpart in light and dark mode.

| Package                               | Purpose                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------ |
| `@brewflocktechnologies-ui/ui-tokens` | DTCG design tokens and generated CSS, Tailwind, Nuxt UI and TypeScript outputs |
| `@brewflocktechnologies-ui/ui-kit`    | Vue components (`P*` prefix): atoms, molecules, organisms, templates           |

## Commands

| Command                                      | What it does                             |
| -------------------------------------------- | ---------------------------------------- |
| `pnpm install`                               | Install the workspace (Node 22, pnpm 10) |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | Quality checks                           |
| `pnpm build`                                 | Build tokens, then the kit               |
| `pnpm storybook`                             | Storybook (from Step 04)                 |
| `pnpm dev`                                   | Playground app                           |
| `pnpm generate atoms Tooltip`                | Scaffold a component (from Step 07)      |
| `pnpm changeset`                             | Record a release note                    |

## Registry access

Packages publish to GitHub Packages. Add `//npm.pkg.github.com/:_authToken=<token>` (a token with `read:packages`) to your user-level `~/.npmrc`. CI writes the same line from `GITHUB_TOKEN`. The repo `.npmrc` holds only the registry line, because an unset `${VAR}` makes pnpm warn on every command.

## Plan

The implementation plan is in [plan/README.md](plan/README.md). Contributing rules are in [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

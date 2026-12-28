# platform-vuenuxt-atomic-library

The design system of a multi-tenant customer support platform: design tokens and a Vue 3 component library (`P*`) that wraps Nuxt UI v4, published to GitHub Packages and consumed by the apps (for example `platform-agentweb`).

The rules, repository map and commands are in `AGENTS.md`, which Claude Code loads through this import. Keep them there, so every agent reads the same text:

@AGENTS.md

## What is specific to this repository

- **Plain Vue, not Nuxt.** Vue 3.5, Vite 7, TypeScript 5.9, Tailwind CSS 4, `@nuxt/ui` `^4.13` through its Vite plugin and Vue plugin. Storybook 10, Vitest 5, Playwright 1.66. Node 22 (`.nvmrc`), pnpm 10.19 workspaces.
- **Two published packages** (`packages/tokens`, `packages/ui-kit`) and one lint plugin (`packages/eslint-plugin`). `apps/storybook` and `apps/playground` are private.
- **Generated, never edited by hand:** `packages/tokens/src/generated`, every `dist`, `api/*.api.json` (written by `pnpm api:report`), `CHANGELOG.md`, `docs/contrast-audit.md`, visual baselines (`__screenshots__`, made only by the `update-visual` workflow).
- **Order matters:** tokens build before anything that lints, type-checks or tests (`pnpm tokens:build`; the root scripts already do it).
- **Installing needs a GitHub token** with `read:packages` in the developer's own `~/.npmrc`. Never write a token into this repository, a command or a reply.
- **Do not publish, version or create baselines from a machine.** CI does all three.
- This repository changes only itself. A change an app needs is released here first, then picked up in the app's own repository and pull request.

Report a gate as passing only if you ran it, and say which you did not run.

## Skills

Skills live in the central `platform-skills` plugin ([brewflocktechnologies-ui/platform-skills](https://github.com/brewflocktechnologies-ui/platform-skills)), not in this repository. Load it with `claude --plugin-dir <your clone>`, or set `CLAUDE_CODE_PLUGIN_DIRS` to the clone. Invoke a skill as `platform-skills:<name>`.

| Skill                           | Use it when                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `adding-kit-component`          | Adding or changing a `P*` component; wrapper or composite; docs gate fails             |
| `styling-with-tokens`           | Writing classes or colours; adding a token; a `ds/*` lint rule fails                   |
| `kit-accessibility-and-content` | Text, announcements, keyboard, status signals, target size                             |
| `testing-kit-components`        | Unit tests, stories, and the parity, visual and a11y browser gates                     |
| `releasing-kit-packages`        | Changesets, API report, lifecycle, deprecation, Nuxt UI upgrades, canary               |
| `writing-typescript`            | Strict-mode errors, casts, declaration output                                          |
| `nuxt-ui`                       | Which Nuxt UI component to wrap, and its API (adapted from the official Nuxt UI skill) |
| `vue-best-practices`            | Component and composable design, reactivity (adapted from vuejs-ai)                    |
| `create-adaptable-composable`   | Composables that take a value, ref or getter (adapted from vuejs-ai)                   |
| `vue-testing-best-practices`    | Flaky, brittle or teleport-related Vue tests (adapted from vuejs-ai)                   |

The last four are adapted from published MIT-licensed skills; their source and licence are kept with them in the central repository.

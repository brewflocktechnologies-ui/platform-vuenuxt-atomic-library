---
name: nuxt-ui
description: Use when choosing which Nuxt UI v4 component a kit component should wrap or compose, when you need a Nuxt UI component's props, slots, events or keyboard behaviour, when picking between similar components (Modal or Slideover, Select or SelectMenu, Toast or Alert), or when working with forms, overlays, the dashboard components or icons.
license: MIT
---

# Nuxt UI v4 in this repository

`@nuxt/ui` `^4.13` (built on Reka UI, Tailwind CSS 4 and Tailwind Variants), used in **plain Vue with Vite, without Nuxt**: `@nuxt/ui/vite` in the Vite config, `@nuxt/ui/vue-plugin` in the app, `<UApp>` as the root. There is no `nuxt.config`, no auto-imported composables from Nuxt, no `NuxtLink`, no SSR.

This skill is the official Nuxt UI skill, cut down and adapted. It teaches which component to use and how Nuxt UI is meant to be used. The kit's own rules are stricter than Nuxt UI's, and **where a reference file disagrees with the rules below, the rules below win.**

## What is different here

| Nuxt UI's advice (in the references)                                                     | In this repository                                                                                                                    |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Customise with the `ui` prop, `class` overrides or `app.config` / `ui({ ui: ... })`      | Never. Only `color`, `variant`, `size` and semantic utilities (skill `styling-with-tokens`)                                           |
| Use `<UButton>` in templates, auto-imported                                              | Import by explicit path: `import UButton from '@nuxt/ui/components/Button.vue'`. Types: `import type { ButtonProps } from '@nuxt/ui'` |
| Brand the app by changing theme colours                                                  | Tokens in `packages/tokens`, tenant colour through `applyTenantTheme`                                                                 |
| `useToast()` directly                                                                    | `usePlatformToast().notify()`                                                                                                         |
| Chat layouts with the Vercel AI SDK and `UChatMessages`                                  | The kit has its own thread; `PMessageBubble` wraps `UChatMessage` only                                                                |
| Examples that use `useFetch`, `useAsyncData`, `definePageMeta`, `NuxtLink`, `navigateTo` | Not available. Data belongs to the app, links are `ULink` / `PLink` with `vue-router`                                                 |

Still true here, from the official skill:

1. The app root is `UApp`: toasts, tooltips and programmatic overlays need it. Stories and tests get it from their setup.
2. Semantic colours only: `text-default`, `text-muted`, `bg-elevated`, `border-default`. Never `text-gray-500`.
3. Icons are `i-{collection}-{name}`; `lucide` is the collection installed (`@iconify-json/lucide`), so icons need no network.
4. To see every slot, variant and default class of a component, read its generated theme file `node_modules/.nuxt-ui/ui/<component>.ts` (after an install and one build), or the component source under `node_modules/@nuxt/ui/dist/runtime/components/`.

## Looking up a component's API

In order of preference:

1. The installed source and types: `node_modules/@nuxt/ui/dist/runtime/components/<Name>.vue`. It is the exact version in use.
2. The docs as markdown: `https://ui.nuxt.com/raw/docs/components/<name>.md`, and the index `https://ui.nuxt.com/llms.txt`.
3. The Nuxt UI MCP server (`https://ui.nuxt.com/mcp`: `get-component`, `get-component-metadata`, `search-components`, `search-icons`), if the developer has added it. Do not add it yourself.

Check what you read against the installed version: the docs follow the latest release.

## References

Load only what the task needs.

| Task                                                      | Read                                                                                                        |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Which component to wrap or compose                        | [component-selection](references/guidelines/component-selection.md), [components](references/components.md) |
| Form fields, validation, errors                           | [forms](references/guidelines/forms.md)                                                                     |
| Modal, slideover, drawer, command palette                 | [overlays](references/recipes/overlays.md)                                                                  |
| `UDashboard*` shell, sidebar and panels (templates layer) | [dashboard](references/layouts/dashboard.md)                                                                |

Caveats for these files, which are unmodified upstream copies:

- They write `<UButton>` as if auto-imported, and call `useOverlay`, `defineShortcuts` and `useTemplateRef` without imports. Here every one is imported explicitly.
- Ignore every `:ui="{ ... }"` in an example (for instance on a modal's footer) and every mention of `appConfig.ui` or `UTheme`.
- Ignore the lines that say to use MCP tools, and the Page, Blog, Pricing, Prose and Content sections of the component index.
- `dashboard.md` is written for Nuxt: `NuxtLayout`, `NuxtPage`, `definePageMeta` and the `layouts/` and `pages/` folders do not exist here, and its first "common mistake" does not apply. Its component, prop and slot tables are what is useful.
- Form examples use Zod 4 (`z.email()`); Zod is not a dependency of the kit.
- The index lists the latest release's components. Check that a name exists in the installed `@nuxt/ui` before wrapping it.

Findings about Nuxt UI in plain Vue that cost time here once are in `docs/verified-versions.md` and `docs/known-issues.md`: read them before assuming a component works without Nuxt.

## Source

- Origin: `skills/nuxt-ui` in <https://github.com/nuxt/ui>, branch `v4`, commit `5ae19904d6bc81ff0eb1edbc516cdd8e161c1074`, copied 2026-12-15.
- Licence: MIT, Copyright (c) 2023 Nuxt. Full text in `LICENSE.md` beside this file.
- Changes: `SKILL.md` rewritten for this repository (plain Vue, explicit imports, the kit's stricter styling rules, API lookup order, no instruction to rely on the MCP server). Installation section removed. Five reference files are kept, unmodified (component index, component selection, forms, overlays, dashboard layout). The conventions and design-system references were left out because most of their content is Nuxt-only or teaches the `ui` prop and theme overrides this kit forbids; the landing, docs, editor, chat, auth, navigation and data-table references were left out as not relevant.

# AGENTS.md

Guidance for AI coding agents and developers in this repository. The detailed plan is in `plan/` (start at `plan/README.md`). The documentation site is Storybook (`pnpm storybook`).

## Repo map

- `packages/tokens`: `@brewflocktechnologies-ui/ui-tokens` (DTCG 2025.10 JSON and generated CSS, Tailwind, Nuxt UI, TypeScript, Figma and docs outputs; tenant theme validation)
- `packages/ui-kit`: `@brewflocktechnologies-ui/ui-kit` (Vue components with prefix `P`, wrapping Nuxt UI v4; theme composables; announcer; shortcut registry)
- `packages/eslint-plugin`: `@brewflocktechnologies-ui/eslint-plugin-ds` (the guardrail rules)
- `packages/theme-engine`: `@brewflocktechnologies-ui/theme-engine` (validates and compiles a tenant theme package into an artefact; publish, rollback, audit, store contract; the `theme-engine` command; AI-assisted mapping checks). Engine coverage threshold is 90% and is never lowered
- `packages/nuxt-theme`: `@brewflocktechnologies-ui/nuxt-theme` (the Nuxt module that resolves the tenant on each request and writes its theme into the HTML)
- `apps/storybook`: the docs site, parity stories and the browser tests
- `apps/nuxt-fixture`: a Nuxt app that tests the module (isolation, rollback, security, first paint). Never published
- `apps/playground`: the component showcase (a tab each for atoms, molecules, organisms and templates), built only from the kit. Add a section for every new component. The inbox used by the packaging test is in `scripts/consumer-app/`
- `docs/`: contributor and governance docs (`governance.md`, `release-process.md`, `quality-gates.md`, `design-workflow.md`) and the theming docs (`tenant-onboarding.md`, `theming-nuxt.md`, `theming-vue.md`, `migration-theme-v2.md`, `theme-operations.md`, `observability.md`, `ai-operations.md`). `api/`: the committed public API reports

## Commands

`pnpm install` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm storybook` · `pnpm generate <layer> <Name> [--wraps <NuxtUiFile>]` · `pnpm changeset` · `pnpm test:coverage` · `pnpm coverage:check` · `node packages/theme-engine/bin/theme-engine.js <validate|compile|report|put|publish|rollback|check|audit>` · `node scripts/rollback-drill.mjs --write` · `pnpm sbom` · `pnpm docs:gate` · `pnpm api:report` · `pnpm size` · `pnpm pack:consumer` · `pnpm check:gates` · `pnpm ds:report` · `pnpm tokens:drift`

## Rules (the kit must look exactly like Nuxt UI)

- Wrap or compose Nuxt UI components only. Pass Nuxt UI's own props (`color`, `variant`, `size`) and slots through.
- Never write theme variables yourself and never use Nuxt UI's `UTheme`. Show a tenant's theme with `PThemeProvider` or the Nuxt module. Do not use `applyTenantTheme`, `clearTenantTheme` or `useTenantTheme` (deprecated). A tenant never sends CSS.
- Never use the `ui` prop, `app.config` component overrides, raw palette classes (`bg-red-500`), custom shadows, radii or fonts, or hard-coded colours.
- Use semantic tokens and Nuxt UI semantic utilities only: `bg-elevated`, `text-muted`, `border-default`, `var(--p-color-text-muted)`, `bg-(--p-color-feedback-success)`.
- Use only tokens that exist (`packages/tokens/dist/docs.json`). Primitives (`--p-color-slate-500`) are never emitted.
- Atomic layers go one way: atoms, then molecules, then organisms, then templates. A lower layer never imports a higher one.
- If a screen needs something the kit lacks, open a component proposal and build it in the kit as `alpha`. Do not style around the kit.
- Exceptions need `// eslint-disable-next-line ds/<rule> -- ds-exception: #<issue> <reason>` and the design system owner's approval.

## Making a component

1. `pnpm generate molecules OwnerBadge` (or `--wraps Badge` for a 1:1 wrapper). It creates the component, `index.ts`, stories, the usage page (`.mdx`), a test, and for a wrapper a parity story, and registers it.
2. A **wrapper** is a pass-through with no declared props (`docs/wrapper-pattern.md`). A **composite** declares its own props, and keeps boolean props out of what it forwards.
3. Fill in the usage page: when to use it, when not, related components, accessibility, keyboard. Add real stories (every variant, size and state, plus loading, empty, error, long text).
4. Work through `docs/component-checklist.md`. Add a changeset. Run `pnpm api:report`.

## Content and accessibility rules

- Plain, calm, sentence case, no exclamation marks. Every text the kit shows lives in `packages/ui-kit/src/messages.ts` (and a test checks the rules).
- Never use colour as the only signal. Owner, author, status and SLA each have text and an icon.
- Never add `aria-live` to a component. Call `announce(text, 'polite' | 'assertive')`. At most one assertive message every 5 seconds is read.
- Every control needs an accessible name; every pointer target is at least 24 x 24 px or isolated; every animation stops for `prefers-reduced-motion`.

## Before you open a pull request

`pnpm lint && pnpm typecheck && pnpm test && pnpm docs:gate`, and for UI changes `pnpm storybook:build && pnpm --filter storybook exec playwright test`. Add a changeset for any change to a published package.

## Using the kit in an app

Read `packages/ui-kit/dist/components.json` (or the Storybook usage page) before choosing a component. It lists every component with its props, events, design tokens, when to use it and its keyboard map. See `docs/AGENTS-for-apps.md` for the text to copy into an app's own `AGENTS.md`.

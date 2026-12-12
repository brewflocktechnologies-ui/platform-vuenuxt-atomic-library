# AGENTS.md

Guidance for AI coding agents and developers. The detailed plan is in `plan/` (start at `plan/README.md`).

## Repo map

- `packages/tokens`: `@brewflocktechnologies-ui/ui-tokens` (DTCG 2025.10 JSON and generated outputs)
- `packages/ui-kit`: `@brewflocktechnologies-ui/ui-kit` (Vue components, prefix `P`, wrapping Nuxt UI v4)
- `apps/storybook`: docs site, parity stories and visual tests
- `apps/playground`: Vite app that consumes the packed kit
- `plan/`: implementation plan, one file per step

## Commands

`pnpm install` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm storybook` · `pnpm generate <layer> <Name>` · `pnpm changeset`

## Rules (the kit must look exactly like Nuxt UI)

- Wrap or compose Nuxt UI components only. Pass Nuxt UI's own props (`color`, `variant`, `size`) and slots through.
- Never use the `ui` prop, `app.config` component overrides, raw palette classes, custom shadows, radii or fonts, or hard-coded colours.
- Use semantic tokens and Nuxt UI semantic utilities (`bg-elevated`, `text-muted`, `border-default`) only.
- If a screen needs something the kit lacks, open a component proposal and build it in the kit as `alpha`. Do not style around the kit.
- Exceptions need `// ds-exception: #<issue> <reason>` and the owner's approval.
- Before opening a PR: `pnpm lint && pnpm typecheck && pnpm test`, and add a changeset.

(This section is expanded in Step 11.)

# Text for an app's AGENTS.md (for example platform-dashboard)

Copy this section into the app's own `AGENTS.md`.

```md
## UI rules for AI coding agents

- Build UI only from `@brewflocktechnologies-ui/ui-kit` components (`P*`). Before choosing one, read
  `node_modules/@brewflocktechnologies-ui/ui-kit/dist/components.json` (props, events, tokens, when to use it, keyboard)
  or the Storybook usage page.
- Use Nuxt UI semantic utilities and design tokens only (`bg-elevated`, `text-muted`, `var(--p-color-text-muted)`).
  Never raw palette classes, hard-coded colours, the `ui` prop, or custom shadows, radii and fonts.
- Never import `@nuxt/ui` in app code, except in `vite.config.ts` and `main.ts`.
- Never write theme variables yourself (`--ui-*`, `--p-*` or a tenant's colours in a style or a stylesheet). Show a tenant's
  theme with `PThemeProvider`, or with the Nuxt module (`@brewflocktechnologies-ui/nuxt-theme`). Never use Nuxt UI's `UTheme`.
  Do not use `applyTenantTheme`, `clearTenantTheme` or `useTenantTheme`: they are deprecated (`docs/migration-theme-v2.md`).
  A tenant never sends CSS: a change to a brand goes through the theme package (`docs/tenant-onboarding.md`).
- If a screen needs something the kit lacks, open a component proposal in the kit repository and wait for an
  `alpha` release. Do not build a look-alike.
- Take text from the kit's messages (`PlatformUI` option `messages`), in plain sentence case without exclamation marks.
- Announce changes through `announce()` and route changes through `usePageAnnouncer().announcePage()`. Never add `aria-live`.
- A one-off exception needs `// ds-exception: #<issue> <reason>` and the design system owner's approval.
- Before opening a pull request run `pnpm lint && pnpm typecheck && pnpm test`.
```

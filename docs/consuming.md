# Using the kit in an app (platform-dashboard)

**Theming.** To show a tenant's brand, read `docs/theming-nuxt.md` (a Nuxt app, with the module) or `docs/theming-vue.md` (a plain Vue app, with `PThemeProvider`). The steps below set up the kit; section 4 says which of the two to choose. A tenant prepares its theme as in `docs/tenant-onboarding.md`. If your app still calls `applyTenantTheme`, see `docs/migration-theme-v2.md`.

The kit ships as two npm packages on GitHub Packages. The app installs them like any other dependency and never imports kit source. The steps below are exactly what the playground does, and `pnpm pack:consumer` proves them on every pull request with the packed tarballs, the oldest and the newest supported Nuxt UI, and a real browser.

## 1. Get access to the registry

`.npmrc` in the app (committed; it holds no secret):

```ini
@brewflocktechnologies-ui:registry=https://npm.pkg.github.com
```

Add the token to your own `~/.npmrc` (a personal access token with `read:packages`). CI writes the same line from `GITHUB_TOKEN`:

```ini
//npm.pkg.github.com/:_authToken=<token>
```

## 2. Install

```sh
pnpm add @brewflocktechnologies-ui/ui-kit
pnpm add @nuxt/ui tailwindcss vue-router @iconify-json/lucide   # peers: the app owns their versions
```

The kit declares `@nuxt/ui ^4.13`, `tailwindcss ^4`, `vue ^3.5` and `vue-router ^4.5 || ^5`. `@brewflocktechnologies-ui/ui-tokens` comes with the kit.

## 3. Wire it up

`vite.config.ts`:

```ts
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { platformThemeBootstrap } from '@brewflocktechnologies-ui/ui-kit/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui({ scanPackages: ['@brewflocktechnologies-ui/ui-kit'] }), // let Nuxt UI see components used inside the kit
    platformThemeBootstrap(), // colour mode and density before first paint (and any palette cached by the deprecated seed functions)
  ],
  resolve: { dedupe: ['vue', 'vue-router', '@nuxt/ui'] }, // one copy, even with pnpm
})
```

`src/assets/main.css` (order matters):

```css
@import 'tailwindcss';
@import '@nuxt/ui';
@import '@brewflocktechnologies-ui/ui-kit/style.css';
@source '../../node_modules/@brewflocktechnologies-ui/ui-kit/dist'; /* Tailwind generates the utilities the kit uses */
```

`src/main.ts`:

```ts
import ui from '@nuxt/ui/vue-plugin'
import { PlatformUI } from '@brewflocktechnologies-ui/ui-kit'

createApp(App).use(router).use(ui).use(PlatformUI, { locale, timeZone }).mount('#app')
```

Wrap the app in `<UApp>` (Nuxt UI needs it for toasts, tooltips and overlays). Then use kit components only:

```vue
<script setup lang="ts">
import { PButton } from '@brewflocktechnologies-ui/ui-kit'
</script>
<template><PButton color="primary">Save</PButton></template>
```

Or have them imported automatically. Nuxt UI already includes `unplugin-vue-components`, so give it the kit's resolver through `ui()` in `vite.config.ts`. Adding a second `Components()` plugin stops the build.

```ts
import { PlatformUIResolver } from '@brewflocktechnologies-ui/ui-kit/resolver'

ui({
  scanPackages: ['@brewflocktechnologies-ui/ui-kit'],
  components: { resolvers: [PlatformUIResolver()] },
})
```

Type-check with `vue-tsc`, as Nuxt UI itself requires.

## 4. Themes

A theme comes from a tenant's checked package, compiled by the theme engine into an artefact. Pick by what your app is.

| Your app                                                                            | Use                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A server-rendered Nuxt app with many tenants                                        | The Nuxt module (`@brewflocktechnologies-ui/nuxt-theme`). See `docs/theming-nuxt.md`. |
| A plain Vue app (a single-page app, or one rendered with Vue's own server renderer) | `<PThemeProvider>` with an artefact. See `docs/theming-vue.md`.                       |
| A page that shows several tenants, or a preview                                     | `<PThemeProvider>` with an artefact, one for each tenant                              |

Never write theme variables yourself and never use Nuxt UI's `UTheme`. The seed-based functions (`applyTenantTheme` and the others) are deprecated; see the end of this section.

### A scoped theme

An artefact is what `theme-engine compile` writes. `<PThemeProvider>` shows its content in that theme and mode, and writes nothing outside its own element, so it works while rendering on a server and several can sit on one page.

```vue
<PThemeProvider id="acme-preview" :artifact="artifact" mode="dark">
  <PButton label="Send reply" />
</PThemeProvider>
```

Dialogs, popovers and toasts opened inside it are drawn inside it, so they follow its theme and mode. See its usage page in Storybook for the limits.

### The Nuxt module

For a Nuxt 4 app that serves many tenants, the module picks the tenant on every request, checks the tenant's theme, and writes its colours, radius, font, density and mode into the server HTML, so the first paint is already right and there is no flash. List it before `@nuxt/ui`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@brewflocktechnologies-ui/nuxt-theme', '@nuxt/ui'],
  platformTheme: { hooks: '~~/server/theme-hooks' },
})
```

The hooks file (who the tenant is, where themes are kept), the options, the colour mode cookie, the Content-Security-Policy and nonce settings, shared-cache headers (`Vary`, `x-theme-key`, and a shared-cache lifetime of 60 seconds or less), the fallback chain (`x-theme-source`) and telemetry are in `docs/theming-nuxt.md`. In pages, use the kit as usual.

### State is per app

`PlatformUI` creates one theme state for each app, and `useTheme()`, `useDensity()` and `useThemeMode()` read it. On a server each request has its own app, so nothing is shared between users. Pass the starting theme (for example from a cookie) as an option:

```ts
app.use(PlatformUI, { theme: { artifact, mode: 'dark', density: 'compact' } })
```

`useTheme()` throws "Install PlatformUI first" when the plugin is missing. It never falls back to a shared object.

### The seed-based functions (deprecated)

`applyTenantTheme`, `clearTenantTheme` and `useTenantTheme` still work in the browser and read the same cache. They take a Tailwind palette name, not a tenant's theme. They log one warning in development and will be removed in the next major version. Do not use them in new code. How to move off them, with before and after code and a codemod, is in `docs/migration-theme-v2.md`.

You can still validate a palette name on the server when a tenant saves it, with no DOM needed:

```ts
import { validateTenantSeed } from '@brewflocktechnologies-ui/ui-tokens/theme'
```

Only the palettes in `allowedPrimaryPalettes` are accepted (see `docs/contrast-audit.md`).

## 5. Lint

Add `@brewflocktechnologies-ui/eslint-plugin-ds` and use `configs.app`. It blocks the `ui` prop, raw palette classes, hard-coded colours and direct `@nuxt/ui` imports (except `vite.config.ts` and `main.ts`).

## Keeping the kit and the app in step

- Pin a caret range (`^1.4.0`). Renovate opens a pull request for each kit release, and the app's own tests run on it before merge.
- To try a kit change before it is released, label its pull request `canary` and install `@brewflocktechnologies-ui/ui-kit@canary`.
- For quick local work on both, `pnpm link` the kit. Before merging, test against a published or canary version. CI and the Docker image install from the registry, never from a linked folder.

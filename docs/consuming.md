# Using the kit in an app (platform-dashboard)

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
    platformThemeBootstrap(), // tenant colours, colour mode and density before first paint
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

There are three ways to give a tenant its theme. Pick by what your app is.

| Your app                                          | Use                                                      |
| ------------------------------------------------- | -------------------------------------------------------- |
| A single-page app with one tenant per browser tab | `applyTenantTheme` with a seed (deprecated, see below)   |
| A page that shows several tenants, or a preview   | `<PThemeProvider>` with an artefact                      |
| A server-rendered Nuxt app                        | The Nuxt module (`@brewflocktechnologies-ui/nuxt-theme`) |

### A scoped theme

An artefact is what `theme-engine compile` writes. `<PThemeProvider>` shows its content in that theme and mode, and writes nothing outside its own element, so it works while rendering on a server and several can sit on one page.

```vue
<PThemeProvider id="acme-preview" :artifact="artifact" mode="dark">
  <PButton label="Send reply" />
</PThemeProvider>
```

Dialogs, popovers and toasts opened inside it are drawn inside it, so they follow its theme and mode. See its usage page in Storybook for the limits.

### The Nuxt module

For a Nuxt 4 app that serves many tenants, the module picks the tenant on every request, checks the tenant's theme, and writes its colours, density and mode into the server HTML, so the first paint is already right and there is no flash.

```ts
// nuxt.config.ts: list the module BEFORE @nuxt/ui
export default defineNuxtConfig({
  modules: ['@brewflocktechnologies-ui/nuxt-theme', '@nuxt/ui'],
  platformTheme: { hooks: '~~/server/theme-hooks' },
})
```

```ts
// server/theme-hooks.ts
import { defineThemeHooks } from '@brewflocktechnologies-ui/nuxt-theme/hooks'

export default defineThemeHooks({
  // From a trusted place only: the host name through your own directory, or a signed-in session.
  // Never a query string, and never a header the browser can set.
  resolveTenant: (event) => tenantForHost(getRequestHost(event)),
  themeSource: {
    getPointer: (tenantId) => store.pointer(tenantId), // { revision }
    getArtifact: (tenantId, revision) => store.artifact(tenantId, revision),
    getLastKnownGood: (tenantId) => store.lastKnownGood(tenantId), // optional
    getAsset: (tenantId, revision, file) => store.file(tenantId, revision, file), // logo, favicon, fonts
  },
  onDegraded: (info) => log.warn(info), // optional: a request fell back
})
```

What it does, and what it needs from you:

- **One tenant for each request.** Nothing is kept between requests, except stylesheets cached by their content hash. A theme that fails its checks (shape, safe values, revision hash, same tenant) is never used: the last known good revision is tried, then the baseline. The response header `x-theme-source` says which.
- **The mode is in a cookie** (`p-mode` by default), so the server knows it. The module sets this for Nuxt UI's colour mode. If you set `colorMode` yourself, keep `storage: 'cookie'` and the same `storageKey`; the module warns when they differ. It also turns off the colour mode's transition style (`disableTransition: false`), because that style has no nonce.
- **Shared caches.** Every themed response sends `Vary: Cookie, Host, Sec-CH-Prefers-Color-Scheme`, and `x-theme-key` names the tenant, revision, mode and file version.
- **Files** come from `/_theme/<tenant>/<revision>.css` and `/_theme/<tenant>/<revision>/<file>`, checked against the artefact's hashes, cached for ever, and sent with a sandbox policy. Change the base path with `assetsBase`.
- **A strict Content-Security-Policy** works. Set `csp` (with `{nonce}` where the response's nonce goes) or `cspNonce: true` and send your own header. The module adds the nonce to every inline script and style it can see. Two things in a Nuxt UI app add their own inline style and need a setting: use `icon: { mode: 'svg' }` (the default mode adds a style element when an icon is first drawn), and keep `colorMode.disableTransition: false`.
- **In pages**, use the kit as usual. `useRenderedTheme()` gives the tenant's name, logo, favicon and origin (`current`, `last-known-good` or `baseline`). A tenant's name is text from a tenant: render it with `{{ }}`, never `v-html`.

The module and the kit share one theme state. `PThemeToggle` and `useThemeMode()` follow Nuxt's colour mode in a Nuxt app, with no second source of truth.

### State is per app

`PlatformUI` creates one theme state for each app, and `useTheme()`, `useDensity()` and `useThemeMode()` read it. On a server each request has its own app, so nothing is shared between users. Pass the starting theme (for example from a cookie) as an option:

```ts
app.use(PlatformUI, { theme: { artifact, mode: 'dark', density: 'compact' } })
```

`useTheme()` throws "Install PlatformUI first" when the plugin is missing. It never falls back to a shared object.

### The seed-based functions (deprecated)

`applyTenantTheme`, `clearTenantTheme` and `useTenantTheme` still work in the browser and read the same cache. They log one warning in development. They will be removed in the next major version.

```ts
import { applyTenantTheme } from '@brewflocktechnologies-ui/ui-kit'
const result = applyTenantTheme({ primary: tenant.primaryColor }) // a Tailwind palette name, such as "indigo"
```

Validate the same value on the server when the tenant saves it, with no DOM needed:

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

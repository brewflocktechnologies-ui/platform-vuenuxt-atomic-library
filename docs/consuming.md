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

## 4. Apply the tenant's brand after sign-in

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

# Theming in a plain Vue app

For a developer of a Vue 3 app that does not use Nuxt (for example a Vite single-page app) and needs to show a tenant's theme. For Nuxt, use the module instead (`docs/theming-nuxt.md`). For how a tenant prepares a theme, see `docs/tenant-onboarding.md`. Setup of the kit itself (registry, Vite plugin, CSS order) is in `docs/consuming.md`.

In plain Vue there is no server step that reads the tenant for you. You get a theme artefact, and you give it to `PThemeProvider`. The provider writes the theme into its own element, and nothing else on the page.

## The pieces

1. `PlatformUI`, the kit's plugin. It creates the theme state for the app. Install it first.
2. An **artefact**: the checked, compiled theme of one tenant (`theme-artifact/1`). You get it by compiling a package with the theme engine, or by loading one that was compiled and published earlier.
3. `PThemeProvider`, which shows its content in the artefact's theme and a mode.

```ts
// main.ts
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import { PlatformUI } from '@brewflocktechnologies-ui/ui-kit'

createApp(App).use(router).use(ui).use(PlatformUI).mount('#app')
```

## Getting an artefact

**Load a published one** (the normal case). Your app asks your own back end for the tenant's current artefact, as JSON. Check it before you use it:

```ts
import { verifyArtifact } from '@brewflocktechnologies-ui/theme-engine'

const checked = verifyArtifact(await fetch('/api/theme').then((r) => r.json()))
if (checked.ok) {
  artifact.value = checked.artifact
} else {
  // Use the default look. Do not render a theme that failed its checks. checked.reason says why, in words.
}
```

`verifyArtifact` checks the shape, that every value is a safe theme value, and that the revision matches the content. The provider checks the variable names and values again before it writes them, and shows a plain message instead of the content when an artefact is not usable. Do not rely on it as the only check.

**Compile one** (a preview, a test, an admin screen). The engine runs in a browser and on a server:

```ts
import { compile, presetPackage } from '@brewflocktechnologies-ui/theme-engine'

const result = compile(presetPackage('indigo'), { preset: 'indigo' })
if (result.ok) artifact.value = result.artifact
```

`presetPackage(name)` makes a tenant package from one of the Tailwind palette names (`presetNames()` lists them). That is how the playground shows `?tenant=indigo` (`apps/playground/src/tenant.ts`). For a tenant's own files, call `compile(files)` with the package files, or use the command line. Reading a package from a folder (`readPackageDir`) and the font reader are in `@brewflocktechnologies-ui/theme-engine/node`, for Node only.

`compile` returns `{ ok: true, artifact, warnings, outputs }` or `{ ok: false, errors, warnings }`. `outputs` holds the cleaned images and fonts, to store next to the artefact.

## Showing it: PThemeProvider

```vue
<script setup lang="ts">
import { PThemeProvider, useThemeMode } from '@brewflocktechnologies-ui/ui-kit'

const { resolved } = useThemeMode()
</script>

<template>
  <PThemeProvider id="app-theme" :artifact="artifact" :mode="resolved">
    <RouterView />
  </PThemeProvider>
</template>
```

| Prop       | What it does                                                                |
| ---------- | --------------------------------------------------------------------------- |
| `artifact` | The compiled theme. A bad one shows a plain message instead of the content. |
| `mode`     | `light` or `dark`. Required. A provider never follows the page by itself.   |
| `density`  | `comfortable` or `compact`. Defaults to the artefact's.                     |
| `as`       | The element to render. Default `div`.                                       |
| `id`       | 3 to 40 lower-case letters, digits and hyphens. Unique on the page.         |

- **The outermost provider renders the one `UApp`.** Nuxt UI needs `UApp` for toasts, tooltips and overlays. Do not wrap a provider in your own `UApp`: you would have two. Dialogs, popovers and toasts opened inside a provider are drawn inside it, so they follow its theme.
- **Mode is yours to pass.** In a plain Vue app, `useThemeMode()` gives `preference` (the person's choice: `light`, `dark` or `auto`) and `resolved` (what is shown). Pass `resolved` as `mode`.
- **Density.** `useDensity()` reads and sets the density of the app's theme state.

## Scopes and nesting

Several providers can sit on one page, side by side or inside each other. That is how a review screen shows a candidate theme next to the current one (`apps/playground/src/pages/ThemeReviewPage.vue`), and how Storybook shows the same component in three tenants. Limits that matter:

- A provider inside another reuses the outer one's overlay target. A dialog opened in the inner scope is drawn in the outer scope's theme.
- The outer provider renders its own toaster. If the page also has one, a toast added from inside the scope may show in both.
- Tailwind's `dark:` variant follows the nearest `.dark` ancestor. A `light` scope inside a dark page still matches `dark:` classes you write yourself. The kit's own components use Nuxt UI's semantic colours and do not depend on it.

The full list is on the usage page of `PThemeProvider` in Storybook.

## One tenant for the whole app

A provider around the whole app works, but the theme is applied when the app has loaded the artefact and rendered, not before the first paint. The visitor can see the default look for a moment. To avoid that:

- keep the artefact in a cache your app reads synchronously (for example a value your server wrote into the page), and pass it to the provider on the first render; or
- use the Nuxt module, which writes the theme into the server HTML.

`platformThemeBootstrap()` (from `@brewflocktechnologies-ui/ui-kit/vite`) is still in the setup in `docs/consuming.md`. It sets the colour mode and density before first paint, and it also applies the cached colours of the old seed-based API. It does not read an artefact.

## Server rendering without Nuxt

The kit and the provider render with Vue's own server renderer: no `document`, no `window`, no storage. This is tested in plain Node:

- `packages/ui-kit/tests/ssr/theme-state.test.ts`: the theme state is per app, so two requests never share a theme, and a provider renders its variables on the server.
- `apps/playground/tests/ssr.test.ts`: the playground pages, including the theme review screen, render with `renderToString` and with `createSSRApp`.

For each request, create a new app, call `app.use(PlatformUI, { theme: { artifact, mode, density } })` with that request's theme, and render. Never keep a theme in a module variable.

## Limits

- One tenant for each document. A single page showing several tenants is for previews and review screens. The platform's own pages serve one tenant at a time.
- Only what the theme contract allows is in a scope: the primary colour scale, radius, font family and density. A provider cannot change anything else.
- `PThemeProvider` is `alpha` in the kit's lifecycle. Its props may change before it is `stable`.
- Do not use Nuxt UI's `UTheme` or write `--ui-*` variables yourself. Both bypass the checks.

## The old seed-based functions

`applyTenantTheme`, `clearTenantTheme` and `useTenantTheme` still work in the browser, and warn once in development. They are deprecated and will be removed in the next major version. They take a Tailwind palette name, not a tenant theme, and write to `:root`. The moves to the new way are in `docs/migration-theme-v2.md`.

## Reading the theme in a component

`useTheme()` returns the app's theme state: `artifact`, `mode`, `density` (refs), and `primary` (the palette name of the old seed-based API, or `null`). It only reads state. It does not apply or clear a theme, and it throws `[platform-ui] The theme state is missing. Install PlatformUI first` when the plugin is missing. Use it to read the current tenant's revision or density, and `PThemeProvider` to change what is shown.

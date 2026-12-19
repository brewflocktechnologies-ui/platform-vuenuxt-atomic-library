# Moving from the seed-based theme to the tenant theme

For a developer of an app that uses `applyTenantTheme`, `clearTenantTheme` or `useTenantTheme`. The kit used to theme an app from one Tailwind palette name (a "seed", such as `{ primary: 'indigo' }`). It now themes an app from a tenant's checked theme: colour scale, radius, font and density, compiled by the theme engine. The old functions still work. This page says what changes and when.

## Timeline

| When                   | What happens                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| This release           | The three functions are **deprecated**. They work as before and log one warning, once, in development only. |
| The next minor release | The `tenantSeed` Storybook global (an alias of `tenant`) is removed.                                        |
| The next major release | The three functions are **removed**. This is a breaking change, announced in the release notes.             |

The warning says: `[platform-ui] applyTenantTheme() is deprecated. Use <PThemeProvider> for a scoped theme, or the Nuxt module for a server-rendered one. It will be removed in the next major version.` The lint rule `ds/deprecated` also reports the three names (see "Finding the call sites").

The next major version has no date yet. Deprecations are removed after at least one minor release and 30 days (`docs/release-process.md`).

## What replaces what

| Old                                            | New                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `applyTenantTheme({ primary })`                | Compile the same palette with `compile(presetPackage(primary))`, then give the artefact to `PThemeProvider` (or to the Nuxt module). |
| `clearTenantTheme()`                           | Stop giving a theme: render the app without `PThemeProvider`, or pass the default artefact. There is no function that clears one.    |
| `useTenantTheme()`                             | `useTheme()` to read the theme state. It has no `apply` or `clear`. See below.                                                       |
| `platformThemeBootstrap()` (Vite plugin)       | Stays for single-page apps. On Nuxt, the module replaces it.                                                                         |
| `tenantSeed` Storybook global                  | The `tenant` global.                                                                                                                 |
| `validateTenantSeed`, `allowedPrimaryPalettes` | Not deprecated. They still validate a palette name on the server. For a tenant's own colour, `theme-engine validate` does the check. |

### `useTheme()` is not a drop-in for `useTenantTheme()`

`useTenantTheme()` returned `{ primary, apply, clear }`. `useTheme()` returns the app's theme state and nothing that changes the page:

- `artifact`: the tenant's compiled theme, or `null`
- `mode`: the mode the server or cache chose
- `density`
- `primary`: the palette name of the old seed-based API. It is filled only when `useTenantTheme().apply` was called. With the new way it stays `null`.
- `modeBinding`: set by the Nuxt module, `null` in plain Vue

Nothing in the kit writes `artifact` to the page. In a plain Vue app, `PThemeProvider` does that (`docs/theming-vue.md`). In Nuxt, the module does (`docs/theming-nuxt.md`).

So code that did `const { primary } = useTenantTheme()` and then showed or used the palette name must now read `artifact.value` (for example `artifact.value?.revision` or `artifact.value?.tenantId`) or know the palette from where it came. Code that called `apply` or `clear` needs a decision, described next, and cannot be changed mechanically.

## Before and after

### A single-page app with one tenant

Before:

```ts
// main.ts
import { PlatformUI, applyTenantTheme } from '@brewflocktechnologies-ui/ui-kit'

applyTenantTheme({ primary: tenant.primaryColor }) // a Tailwind palette name, such as "indigo"
createApp(App).use(router).use(ui).use(PlatformUI).mount('#app')
```

After:

```ts
// theme.ts
import { compile, presetPackage } from '@brewflocktechnologies-ui/theme-engine'

export function artifactFor(palette: string) {
  const result = compile(presetPackage(palette), { preset: palette })
  return result.ok ? result.artifact : null
}
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { PThemeProvider, useThemeMode } from '@brewflocktechnologies-ui/ui-kit'
import { artifactFor } from './theme'

const { resolved } = useThemeMode()
const artifact = artifactFor(tenant.primaryColor)
</script>

<template>
  <PThemeProvider v-if="artifact" id="app-theme" :artifact="artifact" :mode="resolved">
    <RouterView />
  </PThemeProvider>
  <UApp v-else><RouterView /></UApp>
</template>
```

`presetPackage` only knows the Tailwind palette names (`presetNames()`). A tenant that uploaded its own colour needs a compiled artefact from the theme service, not a palette name; see `docs/tenant-onboarding.md`. A palette name that was valid before is still valid.

The provider renders the one `UApp` itself. The `v-else` branch keeps the app working with the default look when there is no theme.

### A Nuxt app

Before: a plugin called `applyTenantTheme` in the browser after sign-in. The first paint used the default colour, then changed.

After: remove that call. Install the module and give it a tenant and a store (`docs/theming-nuxt.md`). The first paint is already right.

### Clearing a theme

Before:

```ts
clearTenantTheme() // on sign-out
```

After: a theme belongs to the tenant of the current page, not to the browser, so there is nothing to clear on sign-out. The next request for another tenant, or for no tenant, gets its own theme or the baseline. In a single-page app, render the app without the provider (or with the default artefact) after sign-out.

### Storybook

The toolbar had a `tenantSeed` global (a palette name). It is replaced by `tenant` (`baseline`, `northstar`, `trailhead`, `bloom`). `tenantSeed` still works for one more release when no `tenant` is chosen, and is then removed. Change any story, parameter or test that sets `tenantSeed`.

## Finding the call sites

- **Lint.** `ds/deprecated` reports an import of `applyTenantTheme`, `clearTenantTheme` or `useTenantTheme` from `@brewflocktechnologies-ui/ui-kit`, with what to do instead. It is part of `configs.app` (`docs/consuming.md`, section 5) and is an error there. Run `pnpm lint`.
- **Codemod.** The kit repository has a script that finds every call site and says what to do about it. It is not in a published package: run it from a checkout of this repository, or copy the file, against your app's folder.

```
node scripts/codemods/theme-v2.mjs <file or folder>            # report only
node scripts/codemods/theme-v2.mjs <file or folder> --write    # also change what is safe to change
node scripts/codemods/theme-v2.mjs <file or folder> --check    # exit 1 while any of the three calls remain
```

What it does:

- It lists each call site with the file, the line and the replacement from the table above.
- It rewrites exactly one pattern: `const { primary } = useTenantTheme()` becomes `const { primary } = useTheme()`, and the import follows.
- It changes nothing else. Every other use gets a comment above it: `// TODO(theme-v2): <name>() is deprecated. Instead, <what to do>.` Those need a decision from a person (which tenant, which store, where the provider goes), so a tool cannot do them.
- Running it twice changes nothing the second time. It looks at `.ts`, `.tsx`, `.js`, `.mjs` and `.vue` files and skips `node_modules`, `dist`, `.nuxt`, `.output`, `coverage` and `storybook-static`.

Read this carefully. After the one rewrite, `primary` is `null` unless something still calls `useTenantTheme().apply`. The rewrite keeps the code compiling and the warning away. It does not keep the behaviour. Look at each place `primary` is used (see "`useTheme()` is not a drop-in" above) and read `artifact` instead.

Run the codemod on a clean working tree, read the diff, and run your tests.

## Checking the move is done

- `pnpm lint` reports none of the three names.
- No warning that starts with `[platform-ui]` appears in the browser console in development.
- Each tenant's colour is correct on first load, in light and dark mode, and in a second tab with another tenant, if your app has one.
- The app still builds with `pnpm build` and passes its own tests.

If something does not fit, do not write the variables yourself. Ask for it as a proposal (`docs/governance.md`).

# Theming in a Nuxt app

For a developer of a Nuxt 4 app that serves several tenants. The module `@brewflocktechnologies-ui/nuxt-theme` picks the tenant on each request, checks the tenant's theme, and writes its colours, radius, font and density into the server HTML. The first paint is already right, with no flash of the default theme.

For a plain Vue app, see `docs/theming-vue.md`. For how a tenant prepares a theme, see `docs/tenant-onboarding.md`. For publishing and rolling back, see `docs/theme-operations.md`.

The module is built and tested in this repository. It has not been published yet (the package version is still `0.0.0`). Until the release, install it from a build of this repository.

## Install

```
pnpm add @brewflocktechnologies-ui/nuxt-theme @brewflocktechnologies-ui/theme-engine @brewflocktechnologies-ui/ui-kit @nuxt/ui
```

List the module **before** `@nuxt/ui`. The module sets Nuxt UI's colour mode to be stored in a cookie, and that has to be in place before Nuxt UI reads its own settings.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@brewflocktechnologies-ui/nuxt-theme', '@nuxt/ui'],
  platformTheme: {
    hooks: '~~/server/theme-hooks',
  },
})
```

Without `hooks`, the module has no tenant to resolve, and every request gets the baseline Nuxt UI look.

## Options

All options go under `platformTheme`.

| Option          | Default            | What it does                                                                                                                    |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `hooks`         | none               | Path or alias of the file that holds your hooks (see below).                                                                    |
| `modeCookie`    | `p-mode`           | Name of the colour mode cookie. Letters, digits, `_` and `-`, 1 to 40 characters.                                               |
| `assetsBase`    | `/_theme`          | Where theme files are served from: `<assetsBase>/<tenant>/<revision>.css` and `<assetsBase>/<tenant>/<revision>/<file>`.        |
| `cspNonce`      | `false`            | Make a nonce for each request and add it to the inline scripts and styles the module writes.                                    |
| `csp`           | empty              | A Content-Security-Policy header value. Write `{nonce}` where the request's nonce goes. When empty, the module sends no policy. |
| `eventSalt`     | empty              | The secret that makes the tenant pseudonym in telemetry. Set the same value on every server. See `docs/observability.md`.       |
| `readTimeoutMs` | `2000`             | How long one read from the theme store may take, 100 to 30000 ms, before the request uses the fallback.                         |
| `vitals`        | `{ endpoint: '' }` | The web-vitals helper. `endpoint` is a path or an `https://` address. Empty turns the helper off.                               |

## The hooks file

```ts
// server/theme-hooks.ts
import { getRequestHost } from 'h3'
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
  onThemeEvent: (event) => log.info(event), // optional: telemetry
})
```

- `resolveTenant(event)` returns the tenant id, or `null` when the request has no tenant. It decides whose brand a visitor sees, so it must read a source the visitor cannot choose. The fixture app (`apps/nuxt-fixture/server/theme-hooks.ts`) reads the host name through a table, and its security tests send a spoofed `?tenant=` and `x-tenant` header to check that they change nothing.
- `themeSource` is where themes are kept. Return `null` for "not found". A thrown error counts as "unavailable" and sends the request down the fallback chain.
- `onDegraded(info)` is called once for each request that did not use the tenant's current revision. `info` has the tenant id, what it was served with (`last-known-good` or `baseline`), a reason in words and a reason code.
- `onThemeEvent(event)` receives the telemetry events. An error thrown in it is ignored, so telemetry cannot break a page.

## Where themes come from: the store

The module reads through `ThemeSource`. The theme engine defines a fuller interface, `ThemeStore`, used when publishing and rolling back, and the module gives you a bridge:

```ts
import { themeSourceFromStore } from '@brewflocktechnologies-ui/nuxt-theme/hooks'
import { FileThemeStore } from '@brewflocktechnologies-ui/theme-engine/node'

const themeSource = themeSourceFromStore(new FileThemeStore('/var/themes'))
```

- `themeSourceFromStore(store)` turns a `ThemeStore` into a `ThemeSource`. The newest earlier revision in the tenant's pointer is used as the last known good revision.
- `FileThemeStore` is the reference store. It keeps themes in files and is meant for tests, the CLI and small set-ups. It is not a decision about where your production store lives.
- A production store implements `ThemeStore` and must pass the conformance suite, in its own CI:

```ts
import { storeConformance } from '@brewflocktechnologies-ui/theme-engine'

for (const c of storeConformance(async () => ({ store: new MyStore() }))) it(c.name, c.run)
```

A revision never changes once it is stored, so an implementation may cache artefacts by revision for ever. Only the pointer changes.

## What the module does

- **One tenant for each request.** Nothing is kept between requests, except stylesheets cached by their content hash. A theme that fails its checks (shape, safe values, revision hash, same tenant) is never used.
- **A fallback chain.** If the current revision cannot be used, the module tries the last known good revision, then the baseline Nuxt UI look. The page works either way. The response header `x-theme-source` says which one was used, and appears only when the answer was not the current revision.
- **The mode is in a cookie** (`p-mode` by default), so the server knows it and writes the right mode into the HTML. If you set `colorMode` yourself, keep `storage: 'cookie'` and the same `storageKey`. The module warns when they differ. It also sets `disableTransition: false`, because the transition style Nuxt adds has no nonce.
- **Files** at `<assetsBase>/<tenant>/<revision>.css` and `.../<revision>/<file>` are checked against the hashes in the artefact, cached for ever, and sent with a sandbox policy.
- **In pages**, use the kit as usual. `useRenderedTheme()` gives the tenant's display name, logo, favicon and where the theme came from (`current`, `last-known-good` or `baseline`). `useThemeAssets()` gives the asset addresses. Both are auto-imported. A tenant's name is text from a tenant: show it with `{{ }}` and never with `v-html`.

The module and the kit share one theme state. `PThemeToggle` and `useThemeMode()` follow Nuxt's colour mode in a Nuxt app, so there is no second source of truth.

You do not write theme variables yourself and you do not use `UTheme`. If one part of a page must show another tenant (an admin preview), use `PThemeProvider` there. See `docs/theming-vue.md`.

## Content-Security-Policy and nonces

A strict policy works. Set `csp` (with `{nonce}` where the nonce goes), or set `cspNonce: true` and send your own header from your own code.

```ts
platformTheme: {
  hooks: '~~/server/theme-hooks',
  csp: "default-src 'self'; script-src 'self' 'nonce-{nonce}'; style-src 'self' 'nonce-{nonce}'",
}
```

This is an example, not a recommended policy. Write the policy your app needs. The module adds the nonce to every inline script and style it can see.

Two things in a Nuxt UI app add their own inline style, and need a setting:

- Use `icon: { mode: 'svg' }`. The default icon mode adds a style element at run time, and it has no nonce.
- Keep `colorMode.disableTransition: false`. The module sets this for you.

The fixture app starts with the strict policy when the environment variable `NUXT_PLATFORM_THEME_CSP` is set, and its security tests check that nothing is blocked.

## Shared caches

A themed page is different for each tenant, mode and revision. Every themed response sends:

- `Vary: Cookie, Host, Sec-CH-Prefers-Color-Scheme`, and `Accept-CH: Sec-CH-Prefers-Color-Scheme`;
- `x-theme-key: <tenant>.<revision>.<mode>.<assetVersion>`, which names exactly what the response depends on.

If a CDN or proxy caches themed pages, it must respect `Vary`, or key on `x-theme-key`. Keep the shared-cache lifetime of themed pages to **60 seconds or less**. The module does not cache the pointer, so a publish or a rollback is seen on the next request that misses the cache, and the 60 seconds is the longest a cache can delay it. `docs/theme-operations.md` sets the target for a rollback at 5 minutes.

Theme files (CSS, logo, fonts) have the revision in their address and can be cached for ever.

## When something is wrong

A request falls back instead of failing. The reason is one of `no-revision`, `not-found`, `invalid` (the artefact failed its checks) or `store-failed` (the store errored or took longer than `readTimeoutMs`). A request with no tenant gets the baseline and no event. See `docs/theme-operations.md` ("`theme.degraded`") and `docs/observability.md` for the questions to ask first.

## Telemetry

Set `onThemeEvent` in the hooks and the same `eventSalt` on every server. The module reports `theme.resolved`, `theme.resolve_duration_ms`, `theme.cache_hit`, `theme.cache_miss`, `theme.degraded` and `theme.error`. `theme.published` and `theme.rollback` come from the publish and rollback operations. Events carry a salted hash of the tenant, the revision, the outcome (`current`, `last-known-good`, `baseline`, `error`), a reason code and a duration, and nothing about a person. See `docs/observability.md`. Who receives the alerts is not named yet.

## Testing your set-up

`apps/nuxt-fixture` is a Nuxt app that uses the module with a fake tenant directory (by host: `northstar.localhost`, `trailhead.localhost`, `bloom.localhost`). It is the reference for a working set-up and holds the tests for:

- isolation: two tenants on one server do not see each other's theme;
- rollback: moving the pointer back shows the old brand on the next request;
- security: a spoofed tenant, markup in a tenant name and a strict policy;
- the browser: first paint, mode switching, no flash.

From the repository root, build the app first, then run the tests:

```
pnpm --filter nuxt-fixture build:app
pnpm --filter nuxt-fixture test:isolation   # isolation and rollback
pnpm --filter nuxt-fixture test:browser     # browser and security
```

`test:e2e` runs all of them and `test:lighthouse` runs the performance check (see `apps/nuxt-fixture/package.json`). In CI these run as the jobs `nuxt-build`, `nuxt-isolation`, `nuxt-browser` and `lighthouse`.

To test your own hooks, write a small app like the fixture, or call your hooks with a fake event and check what `resolveTenant` returns for a host, a spoofed query string and a missing tenant.

---
'@brewflocktechnologies-ui/ui-kit': minor
---

Add `PThemeProvider` (alpha) and per-app theme state. `PlatformUI` now creates one theme state for each app, read by the new `useTheme()` and by `useDensity()` and `useThemeMode()`, so a server never shares a theme between requests. `useNow` starts no timer on a server. `applyTenantTheme`, `clearTenantTheme` and `useTenantTheme` are deprecated (they still work and warn once in development), and `applyDensity` no longer needs `document`.

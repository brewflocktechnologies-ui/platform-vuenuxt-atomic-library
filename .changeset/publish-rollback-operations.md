---
'@brewflocktechnologies-ui/theme-engine': minor
'@brewflocktechnologies-ui/nuxt-theme': minor
---

Add publishing, rollback and operations to the theme engine, and a store-backed theme source and a read timeout to the Nuxt module.

- theme-engine: the lifecycle as a pure function (`next`), the role matrix (`authorize`, `roles.json`), the audit event (`makeAuditEvent`), the `ThemeStore` contract with a conformance suite (`storeConformance`) and a file store (`FileThemeStore`, from `/node`), `publishTheme`, `rollbackTheme`, `checkHealth` and `publishAndVerify`, canary selection (`pickRevision`), and the commands `put`, `publish`, `rollback`, `check` and `audit`.
- nuxt-theme: `themeSourceFromStore` turns any `ThemeStore` into a theme source. A read from the store that takes longer than `readTimeoutMs` (default 2000) counts as a failure and the request uses the last known good revision, or the baseline.

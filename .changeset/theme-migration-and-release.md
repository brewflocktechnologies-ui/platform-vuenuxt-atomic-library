---
'@brewflocktechnologies-ui/eslint-plugin-ds': minor
---

`ds/deprecated` now reports the three theme functions of 0.2.x (`applyTenantTheme`, `clearTenantTheme` and `useTenantTheme`) where they are imported from the kit, with what replaces each. A `functions` option replaces the list. The codemod `scripts/codemods/theme-v2.mjs` and `docs/migration-theme-v2.md` help an app move.

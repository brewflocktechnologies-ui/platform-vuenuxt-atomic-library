# @brewflocktechnologies-ui/eslint-plugin-ds

## 0.2.1

### Patch Changes

- [#12](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/12) [`f5f41c5`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/f5f41c53d8a79c5f92fa71e69a5e63238dc1e025) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Read `--!>` as the end of an HTML comment, as browsers do, when the exception report strips a comment end from a reason.

## 0.2.0

### Minor Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`a07c658`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a07c658e3d836fc5b38be9f8578f17e9e78c9bc9) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the theme contract package (schemas, fixtures, error codes), an empty Nuxt module package, and two lint rules: `ds/no-utheme` and `ds/no-module-reactive-state`.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`88b4234`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/88b4234a010a93c099dbb210a305f7b5e143dfbf) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - `ds/deprecated` now reports the three theme functions of 0.2.x (`applyTenantTheme`, `clearTenantTheme` and `useTenantTheme`) where they are imported from the kit, with what replaces each. A `functions` option replaces the list. The codemod `scripts/codemods/theme-v2.mjs` and `docs/migration-theme-v2.md` help an app move.

### Patch Changes

- Updated dependencies [[`211cfa4`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/211cfa4cd71f0f4c61e87d811ed81bdd74d9fa36), [`43e3160`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43e316097274f94db1a488bc68bede91408da7fb), [`bcd09f9`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/bcd09f9023b00db8804c1f87e8c5f7b5b778d9be)]:
  - @brewflocktechnologies-ui/ui-tokens@0.2.0

## 0.1.0

### Minor Changes

- [`6be3bcd`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/6be3bcdebebb60627f5428182c6c83d9c04ea0da) Thanks [@madhusudancp](https://github.com/madhusudancp)! - Add the `deprecate()` helper to the kit, and the `ds-report` adoption report to the lint plugin. The `ds/deprecated` rule now reads the deprecated components from the kit's `components.json`.

### Patch Changes

- Updated dependencies [[`a02a9ba`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a02a9ba226823f85d5a17388c5498ef7bd8258a4)]:
  - @brewflocktechnologies-ui/ui-tokens@0.1.0

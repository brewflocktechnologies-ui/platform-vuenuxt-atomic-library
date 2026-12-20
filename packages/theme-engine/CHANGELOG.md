# @brewflocktechnologies-ui/theme-engine

## 0.1.1

### Patch Changes

- [#12](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/12) [`f5f41c5`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/f5f41c53d8a79c5f92fa71e69a5e63238dc1e025) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Make the command line kinder to a first-time user. A file that starts with a byte order mark is read. A folder that does not exist says so and exits with 2. A bad tenant id is explained in a sentence. `check` says why it could not reach the app (for example, that nothing is listening). `report` lists the logo, favicon, font files and icons that were used, and its contrast table has a header for the last column. `validate --stage b` says that the platform has stage B switched off.

## 0.1.0

### Minor Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`69230b6`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/69230b698c3eea0dcbc9a7a35bec8e11343c49b1) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add AI-assisted mapping with human approval.
  
  - theme-engine: the suggestion contract (`schemas/mapping-suggestion.schema.json`) and `checkSuggestions`, which discards output that is malformed, names an unknown token, file, line or path, goes past the tenant's stage, proposes anything but an alias or a typed value, carries markup, or copies text from the tenant's files. `buildPatch` and `applyPatch` turn accepted suggestions into a patch that a person applies. The agent permission table (`canCall`, `toolGateway`, `publishWithApproval`), run limits (`createRunBudget`), prompt versions (`promptInfo`, `dataBlock`) and run records written to the audit trail (`recordRun`, the `agent-run` audit action). The evaluation set, scorer, a reference agent and a naive agent, and the prompt injection corpus ship in `ai-eval/`; the prompts ship in `prompts/`. `contrastRows` lists every checked colour pair of an artefact. Tokens now keep their `$description` (`FlatToken.description`).
  - ui-kit: texts for the theme review screen in `messages.ts`.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`211cfa4`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/211cfa4cd71f0f4c61e87d811ed81bdd74d9fa36) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - The hue guard no longer covers the info colour, so blue brand colours (for example #2548b8 and the Tailwind `blue` palette) are allowed. A primary is still refused within 10 degrees of success, warning or error.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`43754df`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43754df28a61cc9bc1278fd925454d4f8980b7dd) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the Nuxt module. It picks the tenant from the app's own hook on every request, checks the theme before using it, writes the tenant's colours, density and mode into the server HTML so there is no flash, and falls back to the last known good theme and then the baseline. Themes are served from content-hashed addresses, and a strict Content-Security-Policy with a nonce for each response is supported. The engine exports `verifyArtifact` and `verifyAssetBytes`. `PlatformUI` keeps a theme state that a host already provided, and the theme state can hand the colour mode to the host (`modeBinding`).
  
  The engine also fixes a rare case where a brand colour on the edge of sRGB (such as `#0c00ea`) gave a shade that rounded to just outside it.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`b059e52`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/b059e52ad6b51ec972f67fff267c6b00a878c358) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add publishing, rollback and operations to the theme engine, and a store-backed theme source and a read timeout to the Nuxt module.
  
  - theme-engine: the lifecycle as a pure function (`next`), the role matrix (`authorize`, `roles.json`), the audit event (`makeAuditEvent`), the `ThemeStore` contract with a conformance suite (`storeConformance`) and a file store (`FileThemeStore`, from `/node`), `publishTheme`, `rollbackTheme`, `checkHealth` and `publishAndVerify`, canary selection (`pickRevision`), and the commands `put`, `publish`, `rollback`, `check` and `audit`.
  - nuxt-theme: `themeSourceFromStore` turns any `ThemeStore` into a theme source. A read from the store that takes longer than `readTimeoutMs` (default 2000) counts as a failure and the request uses the last known good revision, or the baseline.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`f320f8b`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/f320f8b7c0da3b7db792a53b700a39c8659ca605) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add theme events and a size limit for a tenant's stylesheet.
  
  - theme-engine: `makeThemeEvent`, `hashTenant`, `privacyProblem` and the event and reason code lists. An event carries a salted tenant hash, the revision, the outcome and a duration, and is refused if it holds a colour, an address with a query string or an email. `compile` reports the gzipped size of a tenant's stylesheet as `report.cssGzipBytes` and fails with `css-too-large` above 12 KB.
  - nuxt-theme: the `onThemeEvent` hook and the `eventSalt` option send one event per outcome. An optional `vitals: { endpoint }` option reports LCP, INP and CLS from real readers, with a hashed tenant, the revision, the route pattern and a device class. It is off unless an address is given.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`a07c658`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a07c658e3d836fc5b38be9f8578f17e9e78c9bc9) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the theme contract package (schemas, fixtures, error codes), an empty Nuxt module package, and two lint rules: `ds/no-utheme` and `ds/no-module-reactive-state`.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`49e1f54`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/49e1f54d38da9b344bcdc68404db6b14126599be) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the asset checks: zip archive intake with limits (zip bombs are refused before expanding), an SVG allow-list sanitiser, PNG and WebP type checks with metadata removed, woff2 font checks with a metric-matched fallback `@font-face`, icon slot checks, and content-hashed output names. `validate` and `compile` run them, and the artefact lists the stored files.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`bcd09f9`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/bcd09f9023b00db8804c1f87e8c5f7b5b778d9be) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the theme engine: parse, normalize, derive a colour scale from a brand colour, validate, compile to an artefact and to CSS, and the `theme-engine` command line. The tokens package exports its contrast rules (`/contrast`) and DTCG helpers (`/dtcg`) so the engine judges tenant colours like the kit's own.

### Patch Changes

- Updated dependencies [[`211cfa4`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/211cfa4cd71f0f4c61e87d811ed81bdd74d9fa36), [`43e3160`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43e316097274f94db1a488bc68bede91408da7fb), [`bcd09f9`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/bcd09f9023b00db8804c1f87e8c5f7b5b778d9be)]:
  - @brewflocktechnologies-ui/ui-tokens@0.2.0

# @brewflocktechnologies-ui/ui-kit

## 0.3.0

### Minor Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`69230b6`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/69230b698c3eea0dcbc9a7a35bec8e11343c49b1) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add AI-assisted mapping with human approval.
  
  - theme-engine: the suggestion contract (`schemas/mapping-suggestion.schema.json`) and `checkSuggestions`, which discards output that is malformed, names an unknown token, file, line or path, goes past the tenant's stage, proposes anything but an alias or a typed value, carries markup, or copies text from the tenant's files. `buildPatch` and `applyPatch` turn accepted suggestions into a patch that a person applies. The agent permission table (`canCall`, `toolGateway`, `publishWithApproval`), run limits (`createRunBudget`), prompt versions (`promptInfo`, `dataBlock`) and run records written to the audit trail (`recordRun`, the `agent-run` audit action). The evaluation set, scorer, a reference agent and a naive agent, and the prompt injection corpus ship in `ai-eval/`; the prompts ship in `prompts/`. `contrastRows` lists every checked colour pair of an artefact. Tokens now keep their `$description` (`FlatToken.description`).
  - ui-kit: texts for the theme review screen in `messages.ts`.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`43754df`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43754df28a61cc9bc1278fd925454d4f8980b7dd) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add the Nuxt module. It picks the tenant from the app's own hook on every request, checks the theme before using it, writes the tenant's colours, density and mode into the server HTML so there is no flash, and falls back to the last known good theme and then the baseline. Themes are served from content-hashed addresses, and a strict Content-Security-Policy with a nonce for each response is supported. The engine exports `verifyArtifact` and `verifyAssetBytes`. `PlatformUI` keeps a theme state that a host already provided, and the theme state can hand the colour mode to the host (`modeBinding`).
  
  The engine also fixes a rare case where a brand colour on the edge of sRGB (such as `#0c00ea`) gave a shade that rounded to just outside it.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`1a5e731`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/1a5e73172d900c6a455f1600b6a3d68c615bfdf4) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add `PThemeProvider` (alpha) and per-app theme state. `PlatformUI` now creates one theme state for each app, read by the new `useTheme()` and by `useDensity()` and `useThemeMode()`, so a server never shares a theme between requests. `useNow` starts no timer on a server. `applyTenantTheme`, `clearTenantTheme` and `useTenantTheme` are deprecated (they still work and warn once in development), and `applyDensity` no longer needs `document`.

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`739957b`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/739957b1eaefafaeae3693405170a6da78bf7a31) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add `PTextField` (alpha): a single-line text field with its label, hint and error message connected for screen readers, built from `UFormField` and `UInput`. It has no `intent` prop; it takes Nuxt UI's own `size`.

### Patch Changes

- [#5](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/5) [`a07c658`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a07c658e3d836fc5b38be9f8578f17e9e78c9bc9) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Test the kit against Nuxt UI 4.13.3. The supported range is unchanged (`^4.13.0`).
- Updated dependencies [[`211cfa4`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/211cfa4cd71f0f4c61e87d811ed81bdd74d9fa36), [`43e3160`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/43e316097274f94db1a488bc68bede91408da7fb), [`bcd09f9`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/bcd09f9023b00db8804c1f87e8c5f7b5b778d9be)]:
  - @brewflocktechnologies-ui/ui-tokens@0.2.0

## 0.2.0

### Minor Changes

- [#2](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/2) [`60fdeea`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/60fdeeaef76151295898a6dcf0d5cd0ea43f8bb3) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Alpha components for product screens: `PGlyph`, `PBrandMark`, `PPageHeader`, `PStatCard`, `PAgentCard`,
  `PIdentity`, `PFormDialog`, and for the workspace shell `PSideNav`, `PNavDrawer`, `PTopBar`,
  `PAccountMenu`, `PNotificationCenter`, `PPresenceToggle`, `PThemeToggle` and `PWorkspaceLayout`, and for
  sign-in `PAuthCard`, `PAuthStory` and `PSplitAuthLayout`, and for the inbox `PInboxFilters`,
  `PConversationQueue`, `PConversationPanel`, `PReplyBox`, `PHandoffNotice` and `PThreePaneLayout`.

- [#2](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/pull/2) [`6559020`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/65590202ec8fbcddbbe3c87aa60b618b0f18cb9f) Thanks [@brewflocktechnologies-ui](https://github.com/brewflocktechnologies-ui)! - Add ten alpha wrappers around Nuxt UI: PSeparator, PPopover, PCard, PTabs, PBreadcrumb, PChatMessage, PModal, PNavigationMenu, PTable and PSlideover.

## 0.1.0

### Minor Changes

- [`6be3bcd`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/6be3bcdebebb60627f5428182c6c83d9c04ea0da) Thanks [@madhusudancp](https://github.com/madhusudancp)! - Add the `deprecate()` helper to the kit, and the `ds-report` adoption report to the lint plugin. The `ds/deprecated` rule now reads the deprecated components from the kit's `components.json`.

- [`a02a9ba`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a02a9ba226823f85d5a17388c5498ef7bd8258a4) Thanks [@madhusudancp](https://github.com/madhusudancp)! - Release 1 candidate. Tokens: DTCG sources with CSS, Tailwind, Nuxt UI, TypeScript, Figma and docs outputs, tenant theme validation. Kit: 16 atoms, 16 molecules, 10 organisms and 5 templates that look exactly like Nuxt UI, theme composables, the announcer, the shortcut registry and the view-model types.

### Patch Changes

- Updated dependencies [[`a02a9ba`](https://github.com/brewflocktechnologies-ui/platform-vuenuxt-atomic-library/commit/a02a9ba226823f85d5a17388c5498ef7bd8258a4)]:
  - @brewflocktechnologies-ui/ui-tokens@0.1.0

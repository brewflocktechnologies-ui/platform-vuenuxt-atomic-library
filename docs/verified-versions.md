# Verified versions

Latest versions found on the npm registry on 2026-12-12. "Chosen" is what the repo uses. Spike results from Steps 02 and 03 are added to the notes.

| Package            | Latest found  | Chosen            | Notes                                                                            |
| ------------------ | ------------- | ----------------- | -------------------------------------------------------------------------------- |
| Node               | 22.20 (local) | 22 LTS (`.nvmrc`) |                                                                                  |
| pnpm               | 10.19 (local) | 10.19.0           |                                                                                  |
| `@nuxt/ui`         | 4.13.2        | `^4.13` (peer)    | Matches the plan's range. Plain-Vue usage verified in Step 03                    |
| `tailwindcss`      | 4.3.5         | `^4`              |                                                                                  |
| `vue`              | 3.5.47        | `^3.5`            |                                                                                  |
| `vite`             | 8.4.2         | `^7`              | Held at 7 until the Nuxt UI plugin is verified on 8                              |
| `storybook`        | 11.0.5        | `^10` (planned)   | The plan says Storybook 10. Version 11 is out. Decide in Step 04 and record here |
| `style-dictionary` | 5.8.0         | planned           | Step 02 spike                                                                    |
| `vitest`           | 5.1.2         | planned           | Step 04                                                                          |
| `@playwright/test` | 1.66.0        | planned           | Step 04                                                                          |
| `@changesets/cli`  | 3.2.0         | `^3.2`            |                                                                                  |

## Step 02 findings (tokens)

- **Build tool:** a small custom TypeScript build (`packages/tokens/build`, `culori` for colour maths), not Style Dictionary or Terrazzo. It reads DTCG 2025.10 directly (colour objects, `{value, unit}` dimensions and durations, shadow and typography composites) and keeps the light/dark split, the tier rules and the 6 outputs in one place. The authored format stays plain DTCG, so Style Dictionary can be swapped in later.
- **Nuxt UI variables verified in `@nuxt/ui@4.13.2`:** `--ui-text*`, `--ui-bg*`, `--ui-border*`, `--ui-radius: 0.25rem` (in `dist/runtime/index.css`); `--ui-color-<color>-<shade>` for all 7 colours; `--ui-<color>` for the 6 non-neutral colours at shade 500 (light) and 400 (dark); there is no `--ui-neutral`. Default colours: primary green, secondary blue, success green, info blue, warning yellow, error red, neutral slate.
- **Nuxt UI radius scale:** `--radius-xs..3xl` are multiples of `--ui-radius` (0.5, 1, 1.5, 2, 3, 4, 6). The semantic radius tokens emit those `calc()` expressions.
- **Tailwind 4.3.5** ships 26 palettes (it now includes taupe, mauve, mist and olive).
- **Parity test:** `packages/tokens/tests/nuxt-ui-parity.test.ts` reads Nuxt UI's real `index.css` and fails if a mirrored token resolves to a different colour in light or dark.

## Step 03 findings (Nuxt UI in plain Vue)

- **Set-up works as documented.** `@nuxt/ui/vite` plus `ui()` in `vite.config.ts`; `@import 'tailwindcss'; @import '@nuxt/ui';` in the CSS; `app.use(router).use(ui)` with `ui` from `@nuxt/ui/vue-plugin`; `<UApp>` as the root. The Vue plugin needs `vue-router` (it is a peer dependency).
- **Explicit component import path:** `@nuxt/ui/components/Button.vue` (the package maps `./components/*` to `dist/runtime/components/*`). Prop types: `import type { ButtonProps, ButtonSlots } from '@nuxt/ui'`.
- **`scanPackages: ['@brewflocktechnologies-ui/ui-kit']`** works. Building the playground with the kit installed produced the same CSS size as without it, and the JS grew about 1 KB, so Nuxt UI is not duplicated.
- **Icons:** the plugin bundles installed `@iconify-json/*` collections through `virtual:nuxt-ui-icons`, so icons need no network (decision C8). To confirm in a real browser in Step 04.
- **Colour palette variables** (`--ui-color-<color>-<shade>`) are generated at runtime in JavaScript, not in the built CSS.
- **The `@source` path through pnpm symlinks** is not needed while the kit is a workspace dependency, because `scanPackages` finds it. It is verified against a packed tarball in Step 06.
- **Wrapper pattern chosen:** typed pass-through (see `docs/wrapper-pattern.md`). The `defineProps<ButtonProps>()` variant compiled but changed boolean props, so it was rejected.
- **Nuxt UI ships its own ESLint integration** (`@nuxt/ui/eslint`, built on `eslint-plugin-better-tailwindcss`). Not used here. Our rules enforce the kit's stricter policy (no palette shades at all).
- **Not tested yet:** `UChat*`, `UScrollArea` virtualisation and `UDashboard*` in plain Vue (checked when each component is built).

## Step 04 findings (Storybook and the pixel gate)

- **Storybook 10.6.10** with `@storybook/vue3-vite` (the plan said 10; 11 is out). Vite 7 works. Telemetry is switched off with `--disable-telemetry`. `vue-docgen-api` is deprecated in v10 (Storybook warns); switching to the `vue-component-meta` docgen is part of Step 11.
- **Vue plugin:** `viteFinal` adds `@vitejs/plugin-vue` explicitly. Without it, `.vue` files from Nuxt UI were not compiled.
- **CSF:** `export default` must be an object literal (a call such as `parityMeta()` fails indexing). Stories can still be created by calls (`export const X = parityStory(...)`).
- **Playwright 1.66** with Chromium. CI runs it in the `mcr.microsoft.com/playwright:v1.66.0-noble` container (check the tag exists when the workflow first runs).
- **Pixel gate result:** `PButton` is pixel-identical to `UButton` in light and dark for 42 colour x variant pairs, 30 size x variant pairs, 7 state cases and hover and focus on 9 pairs.
- **Two measurement problems found and fixed in the harness:**
  - Rendering kit and reference side by side produced 2 to 30 pixel differences even though the DOM was identical (sub-pixel float rounding at different x positions). The test now loads each side in its own page load, so both are drawn at the same position.
  - Animated spinners differ by timing, so the test freezes animations and transitions on both sides.
- **Self-test:** a story whose "kit" side differs by one pixel must fail the comparison (`tests/selftest.spec.ts`).
- **Icons** are inline SVG from the bundled `@iconify-json/lucide` collection. No network request is needed (decision C8 confirmed).
- **Accessibility gate:** axe finds no serious or critical issues on any story except for `color-contrast`, which is switched off in `tests/a11y.spec.ts` until the Step 05 audit.

## Step 05 findings (theming and contrast)

- **Nuxt UI's default theme does not reach WCAG AA.** 27 of 62 default pairs fail (see `docs/contrast-audit.md`): for example white text on the solid green is 2.22:1 in light mode, and the default focus outline (primary at 25%) is 1.4 to 1.7:1. Each is waived with a usage rule in `packages/tokens/src/a11y-waivers.json`. All waivers are marked `approvedBy: null` until the design lead signs them off.
- **Tenant palettes:** 20 of 26 Tailwind palettes are allowed. Rejected: `blue`, `red`, `rose` (hue within 10 degrees of info or error), and `amber`, `yellow`, `lime` (primary text less legible than the default green). The rule for the rest is "no worse than the default" on every primary-dependent text pair, because a stricter rule would reject all palettes in light mode.
- **Nuxt UI generates `--ui-color-*` in JavaScript** inside `@layer theme`; the tenant colours are written as inline styles on `:root`, which win. Verified in a real browser: a solid `UButton` paints with the tenant colour, with no rebuild.
- **Colour mode:** Nuxt UI's Vue plugin uses VueUse `useDark` with storage key `vueuse-color-scheme`. The kit's `useThemeMode` uses the same key and values (`dark`, `light`, `auto`), so they cannot disagree.
- **Only literal OKLCH** is written for tenant colours, because Tailwind only emits palette variables that a stylesheet uses.

## Step 07 findings (atoms)

- **16 atoms**: 12 pass-through wrappers (Button, Link, Input, Textarea, Select, Checkbox, Switch, Avatar, Badge, Kbd, Tooltip, Icon) and 4 composites (IconButton, Spinner, StatusDot, Timestamp). Select wraps `USelectMenu`.
- **The pixel gate holds for every wrapper**, light and dark, with zero tolerance: 19 parity stories cover colour x variant, size, state, hover and focus for every one.
- **Chromium does not render identical markup identically on every page load.** A few anti-aliased edge pixels (icon strokes, rounded corners) can differ by 1/255 between two loads, and the first load in a fresh page differs from later ones. The gate therefore (a) loads the story once and discards it, (b) takes screenshots until two in a row match, and (c) passes a case when some kit capture is byte-identical to some reference capture (up to 4 loads each). A real difference never matches, and the self-test (a component one pixel off) must keep failing.
- **Ids:** Vue and Reka UI number ids per instance (`v-0-1`, `reka-...`), so the jsdom HTML comparison numbers them by first appearance.
- **Target size (WCAG 2.5.8):** Nuxt UI draws a 16 px checkbox and a 20 px switch. They pass through the "spacing" exception, and inline links through the "inline" exception. The test applies both exceptions, so it fails when a small control is crowded by another one.
- **Generic components:** Nuxt UI's inputs are generic, which Storybook's strict `Meta` typing cannot express, so stories for wrappers are typed loosely (`component: PX as never`).
- **A string alias for declaration emit:** `components.ts` types the registry as `Record<ComponentName, Component>`; inferring it exposed a pnpm-internal path (TS2742).

## Step 08 findings (molecules and shared services)

- **13 molecules from the inventory plus the three approved additions** (`PFormField`, `PAlert`, and `PSkeleton` as an atom): 32 components in total across atoms and molecules.
- **`PToast` is a composable, not a component.** A Reka UI toast needs the toaster that `<UApp>` provides, so a stand-alone wrapper cannot render in a story or a test. `usePlatformToast().notify()` adds toasts with safe defaults (an icon per colour, a close button, errors stay until closed). It does not announce a second time, because Nuxt UI's toasts already sit in a live region. This differs from the plan, which said toasts would route through `useAnnouncer`.
- **`useAnnouncer`** creates two live regions in `<body>` on first use: polite (`role=status`) and assertive (`role=alert`). An assertive message that arrives within 5 seconds of the last is held and only the latest is read when the window ends (tested with fake timers).
- **Messages:** `defaultMessages` holds every text the kit shows (English, sentence case, no exclamation marks). An app passes `messages` to `PlatformUI` to translate; missing keys fall back to English.
- **A template that starts with an HTML comment is a fragment**, so a test's `wrapper.attributes()` reads the comment. Keep comments inside the root element or in the script.
- **Tailwind only generates the classes it can see.** Storybook's CSS needs `@source` for the kit's own source (`h-(--p-conversation-row-height)`, `bg-(--p-color-feedback-success)`); apps get the same through `@source` on the kit's `dist`. Until that was added, the row height token had no effect in Storybook, which the density test caught.
- **Composites built on Nuxt UI components** keep Nuxt UI's own props: `PConversationListItem` is a `UButton` (ghost, or soft when selected) with its own content; a hand-made button would trip `ds/no-imitation-html`.
- **Kit JavaScript is 33 KB gzip** for 32 components, against a 60 KB budget for the whole of release 1.

## Step 09 findings (organisms)

- **10 organisms** at `beta`: ConversationList, ChatThread, Composer, AiDraftPanel, HandoffPacketCard, ContactPanel, CommandPalette, AgentStatusMenu, ShortcutSheet, FilterBar. 42 components in the kit now.
- **View-model types** live in the kit (`src/types.ts`, exported as types): `ConversationSummary`, `ChatMessage`, `HandoffPacket`, `AiDraft`, `FilterState`, `CommandGroup` and others. The dashboard maps its API data to them.
- **Shortcuts:** `useShortcuts()` keeps one registry. `PShortcutSheet` reads it, so the sheet cannot drift from what works. Keys are matched exactly, symbols such as `?` ignore Shift, letters do not, and nothing fires while typing in a field unless a shortcut asks for it (`Mod+K` and `Mod+Enter` do).
- **Virtual list:** `@tanstack/vue-virtual` (already a Nuxt UI dependency) renders only the rows in view: with 1000 conversations about 20 rows are in the page. jsdom has no layout, so the list takes a `viewportHeight` fallback.
- **Thread behaviour:** the agent's own message always scrolls into view; a customer or AI message scrolls only when the agent is already at the end, otherwise a "New messages (n)" button appears. New inbound messages are announced politely through `useAnnouncer`; the thread itself is `role=log` with `aria-live=off`.
- **Composer:** the `/` list is a combobox with `aria-activedescendant`; Enter sends and Shift+Enter makes a new line; it never sends while an input method is composing. The note mode changes the label, the lock, the surface (author.note tokens) and the button.
- **Streaming:** the AI draft is not a live region while it streams (`aria-live=off`); it is announced once when complete.
- **Not done, and why:**
  - The command palette does not announce result counts: Nuxt UI's fuzzy search does not expose the count.
  - `PAgentStatusMenu` shows presence only, not the connection (use `PConnectionBanner`).
  - Nuxt UI's `UChatMessages` is not used for the thread: its message list expects the Vercel AI SDK message shape, and the kit needs its own five authors. `PMessageBubble` wraps `UChatMessage` instead.
- **Size:** measured the way a bundler sees it (`@size-limit/esbuild`, with Vue, Nuxt UI, VueUse and the tokens excluded): the whole kit is 20.7 KB gzip against the 60 KB budget; `PButton` alone is 637 bytes. The earlier per-file sum overstated it.
- **Performance tests** (Playwright): 1000 conversations render under 60 rows and open within 8 s; 500 messages open at the end within 10 s, with no long task over 3 s. The budgets are generous on purpose.

## Step 10 findings (templates)

- **5 templates** at `beta`: AppShell, InboxLayout, SettingsLayout, ErrorPage, SignInLayout. 47 components in the kit now (16 atoms, 16 molecules, 10 organisms, 5 templates).
- **The Nuxt UI dashboard components work in plain Vue** (`UDashboardGroup`, `UDashboardSidebar`, `UDashboardPanel`, `USlideover`, `UError`, `UAuthForm`, `UNavigationMenu`) with the Vue plugin. Their `useNuxtApp` and `useRoute` imports are provided by it. `UDashboardSidebar` needs `vue-router`.
- **Keyboard resizing of panes does not exist in Nuxt UI.** Its resize handle has `role="separator"` but no key handling, so `PInboxLayout` offers mouse resizing only (switch it off with `:resizable="false"`). The panes have fixed sensible widths, and `Alt+1`, `Alt+2`, `Alt+3` jump between them.
- **The skip link is a plain `<a>`.** `PLink` (a router link) turned `#main-content` into a navigation to `/`.
- **Template refs in `<script setup>` must be top-level variables** with the same name as the `ref` attribute; a property of an object does not bind.
- **The inbox demo** (`apps/playground/src/InboxDemo.vue`) uses only kit components and passes the dashboard lint config with no violations. It is tested **from the packed tarballs, with the keyboard alone**: open a conversation, take over, reply, add a private note, hand back (5 tasks), plus the command palette, the shortcut sheet, the skip link and `j` and `k`. Every Tab stop must show a visible focus, no pointer event may happen, and axe finds no serious issue. It passes with Nuxt UI 4.13.0 and with the latest.
- **Visual baselines for composites are not created locally.** They must be made on Linux in the pinned container (the `update-visual` workflow). Until then the template stories are not tagged `visual`; they are covered by the render, a11y and target-size tests.
- **Release candidate:** `.changeset/release-1-candidate.md` makes the next "Version packages" pull request a minor release of both packages. Nothing has been published.

## Step 11 findings (documentation and AI-agent artefacts)

- **`components.json`** (shipped as `@brewflocktechnologies-ui/ui-kit/components.json`, with `components.schema.json`) is built from the real source on every kit build: props and events from `vue-component-meta`, the design tokens the source uses, and the usage, accessibility and keyboard notes from each usage page. It is validated against the schema in a test, and the test fails on placeholder descriptions.
- **`vue-component-meta` cannot read the props of a pass-through wrapper** (it has none, and the cast type hides them). The generator reads them from the Nuxt UI component the wrapper wraps (`@nuxt/ui/dist/runtime/components/Button.vue`, added with `updateFile`). The 44 props of `PButton` come from `UButton`. Slots are not extracted: Nuxt UI declares them through `defineSlots` in a form the checker returns empty.
- **Docs pages (MDX) carry the lifecycle as a tag**: `<Meta tags={['lifecycle:beta']}>`. The sidebar label (`.storybook/manager.ts`) reads "Usage (beta)". The docs gate keeps the tag, the `**Lifecycle:**` line, `components.meta.json` and the stories equal.
- **Content rules are a test** (`messages.test.ts`): 148 messages in sentence case, no exclamation marks, no "please", "oops" or "sorry", no jargon, known placeholders only.
- **All 60 documentation pages open and pass axe** (`docs-pages.spec.ts`); the sections test requires the six patterns, the principles, accessibility, voice and tone, microcopy and one usage page per component.
- **Not done:** the screen-reader pass (manual, per release: `docs/accessibility-release-checklist.md`), Storybook's `vue-docgen-api` to `vue-component-meta` switch (a warning only), and result-count announcements in the command palette.

## Step 12 findings (governance, design-tool sync, adoption)

- **`pr.yml` had duplicate job keys.** The Step 01 placeholders (`stories`, `a11y`, `parity`, `visual` with `if: false`) were still at the end of the file after Steps 04 and 06 added the real jobs. A repeated key in a YAML mapping is invalid for GitHub. They are removed, and `scripts/check-gates.mjs` now throws on a duplicate job.
- **Gate traceability** (`pnpm check:gates`, in the `docs` job): `docs/quality-gates.json` maps 21 gates to the 18 jobs of `pr.yml`. It fails when a gate has no job, the job is `if: false`, the job does not run the named command, a gate is missing from `docs/quality-gates.md`, or a job has no gate. Verified by turning a job off. Required status checks in branch protection are a repository setting that this repository cannot set from code: a repository admin has to tick them.
- **Adoption report** (`ds-report`, in `@brewflocktechnologies-ui/eslint-plugin-ds`): parses `.vue` templates with `vue-eslint-parser`, counts kit (`P*`), raw Nuxt UI (`U*`) and native elements, and runs the app guardrail config for violations and `ds-exception` comments. The demo app reads 100% (12 kit components), 0 violations. The `platform-dashboard` baseline has not been taken: that app is not in this repository.
- **`ds/deprecated` now reads the deprecated list from the kit's `components.json`**, and the kit has a `deprecate()` helper (a development-only warning, once per component). No component is deprecated yet.
- **Drift check** (`packages/tokens/scripts/drift.ts`, `drift-check.yml`): compares `design/figma-export.json` with the generated Tokens Studio file and opens a `token-drift` issue. With no export it passes with a note. It has never run against a real Figma export: the designer has to make the first one, and the import route (DTCG variables or Tokens Studio) is still to be chosen.
- **Metrics** (`scripts/metrics.mjs`, `metrics.yml`): monthly issue with the lifecycle counts, kit share, exceptions and unapproved waivers, plus open `a11y`, `token-drift`, `component-proposal` and `ds-exception` issues. "Median time from proposal to beta" is not automated: it needs issue history that does not exist yet.
- **Not done, and why (also in `docs/tenant-test-readiness.md`):** the owner and design lead are unnamed so `CODEOWNERS` stays commented out; all 27 contrast waivers are unapproved; nothing is published; Storybook is not deployed (no Cloudflare project); no component is `stable`; Linux visual baselines for composites are not made; the screen-reader pass is manual; the dashboard is not migrated.

## Plan 2, Step 01 (theme foundations)

- **`@nuxt/ui` 4.13.3** is now the development version (devDependency `^4.13.3` in tokens, ui-kit, storybook and playground). The kit's peer range stays `^4.13.0`. The Nuxt UI parity test in `packages/tokens` and the Linux parity, visual and axe gates were re-run on it; all 576 parity, visual and axe tests passed on Linux (Playwright 1.66.0 container) with no baseline changes.
- **`@vitest/coverage-v8` 5.1.2** added for coverage. Baselines are in `docs/coverage-baseline.md`.
- **`@nuxt/kit` and `@nuxt/schema` 4.7.x** are dependencies of `@brewflocktechnologies-ui/nuxt-theme`. The package is built with `tsc` for now and moves to `@nuxt/module-builder` only if Step 05 needs it.
- **`ajv` 8.20** validates the theme schemas in tests (a dev dependency of `theme-engine`).

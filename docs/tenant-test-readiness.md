# Tenant-test readiness

Status on 2026-12-19. A box is ticked only when it is true and checked. Where a number comes from a run, the run is named. Nothing here was checked against the registry or the repository settings: those need an administrator, and the boxes about them stay open.

## Kit

- [x] Tokens: DTCG source, generated CSS, Tailwind, Nuxt UI palettes, TypeScript, Figma and docs outputs, validated, with a parity test against Nuxt UI's own CSS
- [x] 83 components, every one with stories, a usage page, a test and a lifecycle tag (`pnpm docs:gate`, count from `packages/ui-kit/src/components.meta.json`)
- [x] 1:1 wrappers are pixel-identical to Nuxt UI in light and dark (`parity` job, zero tolerance)
- [x] Installs and runs from the packed packages with the minimum and the latest Nuxt UI, and the inbox demo works with the keyboard only
- [x] The kit is about 40 kB gzip against its 45 kB limit (`pnpm size`, last measured with the review screen added)
- [x] `components.json`, `AGENTS.md` and the app agent text for AI coding agents
- [ ] **All components at `beta` or better: 47 of 83 are at `beta` and 36 at `alpha`. At `stable`: 0%, target 80%.** The 36 `alpha` components were added for product screens and the tenant matrix. Promotion needs a real screen to use each one for a release
- [x] Visual baselines for the composite components: 32 baselines made on Linux with the `update-visual` workflow, approved by the design lead (Madhusudan) on 2026-12-20

## Multi-tenant theming

What is built and tested in this repository:

- [x] The theme contract: tenant package, canonical model and artefact, with schemas (`docs/rfc/theme-contract-v1.md`)
- [x] `theme-engine`: validation, contrast checks in both modes, the hue guard, asset checks (logo, favicon, fonts, icons), deterministic compile, store contract and conformance suite, lifecycle and roles, audit log, publish and rollback, health check, events, and the `theme-engine` command line. Its coverage threshold is 90% and has not been lowered
- [x] `PThemeProvider` for a scoped theme, per-app theme state, `PTextField`, and the tenant matrix stories (button, badge, text field, card; baseline and three test tenants; light and dark)
- [x] `nuxt-theme`: the Nuxt module, tested in `apps/nuxt-fixture` for isolation between tenants, rollback, a strict Content-Security-Policy, spoofed tenants and first paint
- [x] A rollback drill that passed on 2026-12-19: 1.5 seconds from the failed check to a healthy one, against a target of 5 minutes (`docs/drills/rollback-2026-12-19.md`). It ran on the fixture app with the file store, not on a real service
- [x] AI-assisted mapping with the checker, the agent permissions, the injection corpus, the evaluation set and the theme review screen. People decide; an agent cannot publish (`docs/ai-operations.md`, `docs/ai-eval.md`)
- [x] Documents for tenants and developers: `docs/tenant-onboarding.md`, `docs/theming-nuxt.md`, `docs/theming-vue.md`, `docs/migration-theme-v2.md`, `docs/theme-operations.md`, `docs/observability.md`
- [x] An internal dry run of the whole path with the `northstar` test tenant (`docs/pilot-record.md`). It is a dry run: nobody outside the project took part
- [ ] **A pilot with a real tenant.** Not done. It needs a tenant, and the people who approve and publish
- [ ] **The documents tested by someone who did not build them.** Not done. If that person needs help, the documents are not finished
- [x] **The theme contract approved** (`docs/rfc/theme-contract-v1.md`, approved on 2026-12-20 by Madhusudan as owner and design lead)
- [x] **The 10 degree hue guard and blue brands.** Decided: the info colour is exempt, so blues such as `#2548b8` (the demo colour in the product requirements document) pass. Success, warning and error are still guarded, and a tenant cannot override that. The owner and the design lead confirmed it when they approved the theme contract (2026-12-20)
- [ ] **Font licences reviewed by legal.** The platform records the licence a tenant declares and does not check it
- [ ] **Stage B** (neutrals, secondary and feedback colours) is built and tested, and switched off by policy. Turning it on is a decision for the owner
- [x] **`theme-engine` and `nuxt-theme` published** at `0.1.0` on 2026-12-20, with `ui-tokens` 0.2.0, `ui-kit` 0.3.0 and `eslint-plugin-ds` 0.2.0. The release record is `docs/theming-release.md`. The registry page itself has not been looked at by a person with access

## Accessibility

- [x] axe on every story, target sizes, reduced motion, announcer rules, keyboard map per component
- [x] A keyboard test of the Theme review tab (`apps/storybook/tests/theme-review.spec.ts`)
- [ ] **Contrast waivers: 27 recorded, 0 approved** (`approvedBy: null` in `packages/tokens/src/a11y-waivers.json`, counted again on 2026-12-19). The owner and the design lead need to review `docs/contrast-audit.md`
- [ ] A screen-reader pass for the release (`docs/accessibility-release-checklist.md`). Manual, not done
- [ ] Presence and connection colour mapping signed off by the design lead
- [x] **The loading spinner of `PButton` and reduced motion.** Fixed: `tokens.css` sets Tailwind's `--animate-spin` to `none` under `prefers-reduced-motion: reduce`, so a loading `PButton` (and any other Nuxt UI loading icon) stands still, and the label still says what is happening. No Nuxt UI component is touched. A browser test holds it (`apps/storybook/tests/reduced-motion.spec.ts`)
- [ ] Two more limits that Nuxt UI has and the baseline shares, so the tenant rule is "no worse than the baseline": the solid green button on hover is 2.2:1 (one of the waivers), and an input's boundary is a shadow that forced colours removes

## Process

- [x] Quality gates traced to jobs (`pnpm check:gates`, 40 gates)
- [ ] **All gates set as required status checks in branch protection.** A repository admin does this once. The jobs are listed in `docs/quality-gates.md`, and include the ones added for theming (`nuxt-build`, `nuxt-isolation`, `nuxt-browser`, `theme-engine` and `lighthouse`)
- [x] **Owner and design lead named in `.github/CODEOWNERS`** (decision C3): Madhusudan holds both roles
- [ ] **Owners named** for the approval step of a tenant theme, the alerts, the dashboard of real-reader metrics and the on-call rota (`docs/governance.md`)
- [x] **The runbook reviewed by the person on call** (`docs/theme-operations.md`): Madhusudan, interim on call, signed `docs/on-call-handover.md` on 2026-12-20. They did not run the commands themselves; the drill was run for them
- [ ] First monthly review held. The `Monthly metrics` workflow opens the issue
- [ ] Labels created (`.github/labels.yml`)

## Delivery

- [x] `ui-kit` 0.2.0, `ui-tokens` 0.1.0 and `eslint-plugin-ds` 0.1.0 were released through the Version packages pull request (the changelogs record it). The registry itself was not queried for this update
- [x] The release with the new packages, the software bill of materials and the build attestation has run once (2026-12-20). Its last step, attaching the bill of materials to a GitHub release, failed because nothing pushed the tag; the five releases were made by hand and `release.yml` now pushes the tag and makes the release. That fix has not run yet: the next Version packages release is its first run
- [ ] The supply-chain items that need a person: `vaul-vue` has no licence, `lightningcss` is MPL-2.0, `caniuse-lite` is CC-BY-4.0, and CodeQL is on and passes (`docs/supply-chain.md`). Known advisories in `tar` (used only by the fixture) are accepted until 2027-03-31
- [ ] Storybook deployed behind Cloudflare Access with a preview per pull request (`storybook-deploy.yml` is ready, the Cloudflare project and access policy are not set up)
- [ ] `platform-dashboard` on a published (not canary) version, installing from the registry, with the baseline taken (`docs/migration.md`) and `ds-report` in its CI, 95% or more
- [ ] Renovate enabled on the dashboard for kit updates
- [ ] Design tool library set up and the first token import and drift run done (`docs/design-workflow.md`)

## Decisions still open

The 27 contrast waivers, design tool confirmation (C2), the AI disclosure wording, and the chat widget timing. The platform's own agents and CI for the AI-assisted mapping are also not set up: the repository holds the checker, the permissions and the evaluation, and no agent runs against a real service yet.

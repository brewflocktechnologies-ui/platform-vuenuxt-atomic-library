# Tenant-test readiness

Status on 2026-12-12. A box is ticked only when it is true and checked.

## Kit

- [x] Tokens: DTCG source, generated CSS, Tailwind, Nuxt UI palettes, TypeScript, Figma and docs outputs, validated, with a parity test against Nuxt UI's own CSS
- [x] 47 components, every one with stories, a usage page, a test and a lifecycle tag (`pnpm docs:gate`)
- [x] 1:1 wrappers are pixel-identical to Nuxt UI in light and dark (`parity` job, zero tolerance)
- [x] Tenant theming at runtime with the contrast gate and the allowed-palette list
- [x] Installs and runs from the packed packages with the minimum and the latest Nuxt UI, and the inbox demo works with the keyboard only
- [x] Whole kit about 24 kB gzip against the 60 kB budget
- [x] `components.json`, `AGENTS.md` and the app agent text for AI coding agents
- [ ] **All components at `beta` or better: yes, 47 of 47 at `beta`. At `stable`: 0%, target 80%.** Promotion needs a real screen to use each one for a release
- [ ] Visual baselines for the composite components. They have to be made on Linux with the `update-visual` workflow, and approved by the design lead

## Accessibility

- [x] axe on every story, target sizes, reduced motion, announcer rules, keyboard map per component
- [ ] **Contrast waivers: 27 recorded, 0 approved** (`approvedBy: null` in `packages/tokens/src/a11y-waivers.json`). The owner and the design lead need to review `docs/contrast-audit.md`
- [ ] A screen-reader pass for the release (`docs/accessibility-release-checklist.md`). Manual, not done
- [ ] Presence and connection colour mapping signed off by the design lead

## Process

- [x] Quality gates traced to jobs (`pnpm check:gates`)
- [ ] **All gates set as required status checks in branch protection.** A repository admin does this once
- [ ] **Owner and design lead named in `.github/CODEOWNERS`** (decision C3). Until then the file is commented out
- [ ] First monthly review held. The `Monthly metrics` workflow opens the issue
- [ ] Labels created (`.github/labels.yml`)

## Delivery

- [ ] **Kit published.** Nothing has been published. The release workflow is ready (GitHub Packages)
- [ ] Storybook deployed behind Cloudflare Access with a preview per pull request (`storybook-deploy.yml` is ready, the Cloudflare project and access policy are not set up)
- [ ] `platform-dashboard` on a published (not canary) version, installing from the registry, with the baseline taken (`docs/migration.md`) and `ds-report` in its CI, 95% or more
- [ ] Renovate enabled on the dashboard for kit updates
- [ ] Design tool library set up and the first token import and drift run done (`docs/design-workflow.md`)

## Decisions still open (see `plan/00-decisions-and-risks.md`)

Name of the design system owner and the design lead (C3), design tool confirmation (C2), the AI disclosure wording, and the chat widget timing.

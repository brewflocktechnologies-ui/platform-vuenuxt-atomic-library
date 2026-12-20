# Release of the theming capability

The record of what this release contains, how it is versioned, when it may be called 1.0, and what has to be true before it is published. The owner signs the last section.

## What is in it

Tenant theming, in three layers that each have a contract (`docs/rfc/theme-contract-v1.md`):

- **The tenant package.** A manifest, token files in the DTCG 2025.10 format and assets. `docs/tenant-onboarding.md` says what to send.
- **The theme artefact.** What the engine compiles from a package: CSS variables for light and dark, hashed assets and a report. The same package always gives the same revision.
- **The runtime.** `<PThemeProvider>` for a scoped theme on a page, and the Nuxt module for a theme written into the server HTML.

And around them: validation and contrast checks, an assets pipeline (logo, favicon, fonts, icons), a store contract with a file store, publish and rollback with an audit trail, a health check, theme events, AI-assisted mapping with people deciding, and gates for coverage, size, speed and supply chain.

| Package                                      | Version before | Version after the release pull request | Change                                                                                                                   |
| -------------------------------------------- | -------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `@brewflocktechnologies-ui/theme-engine`     | not published  | 0.1.0                                  | new                                                                                                                      |
| `@brewflocktechnologies-ui/nuxt-theme`       | not published  | 0.1.0                                  | new                                                                                                                      |
| `@brewflocktechnologies-ui/ui-tokens`        | 0.1.0          | 0.2.0                                  | minor: the `/contrast` and `/dtcg` exports                                                                               |
| `@brewflocktechnologies-ui/ui-kit`           | 0.2.0          | 0.3.0                                  | minor: `PThemeProvider`, `PTextField`, theme composables, texts for the review screen; the seed functions are deprecated |
| `@brewflocktechnologies-ui/eslint-plugin-ds` | 0.1.0          | 0.2.0                                  | minor: `ds/no-utheme`, `ds/no-module-reactive-state`, and `ds/deprecated` reports the seed functions                     |

The versions come from the changesets (`.changeset/`). Nothing is breaking: the 0.2.x calls still work. This is a **minor** release on a 0.x line.

## What is deprecated

| Old (0.2.x)                              | New                                                                                    | Removed                |
| ---------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------- |
| `applyTenantTheme({ primary })`          | Compile the preset with the engine, give `<PThemeProvider>` or the module the artefact | the next major version |
| `clearTenantTheme()`, `useTenantTheme()` | `useTheme()`                                                                           | the next major version |
| The `tenantSeed` Storybook global        | The `tenant` global                                                                    | the next minor version |
| `platformThemeBootstrap()`               | Kept for single page apps. On Nuxt the module replaces it                              | not removed            |

They warn once in development. `ds/deprecated` reports them in apps, and `scripts/codemods/theme-v2.mjs` finds them. `docs/migration-theme-v2.md` has the steps.

## When it may be called 1.0

By evidence, not by date. All of these:

1. Every gate in `docs/prd-checklist-mapping.md` is green for two releases in a row.
2. The contrast waivers (27 at the last count) are approved by the owner and the design lead.
3. The manual screen reader pass of `docs/accessibility-release-checklist.md` is done.
4. The pilot tenant (`docs/pilot-record.md`) has been live for a month without a rollback caused by the library.
5. Components move from `beta` to `stable` where their stories and documents are complete.
6. A person who did not build it has onboarded a tenant from the documents alone.

The owner confirms the list, and signs below when it is met.

## Closing check: what must not have crept in

The PRD lists what is out of scope. Checked on 2026-12-19, against this branch:

| Out of scope                        | Where it is held                                                                                                                                                                           | Result |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Arbitrary tenant CSS or JavaScript  | The manifest schema allows tokens and assets only. SVG is cleaned and scripts are refused (`svg-forbidden`). The hostile corpus runs in `theme-engine`. Tenant text is escaped in the page | none   |
| Tenant specific component forks     | One kit, and the lint rules `ds/no-ui-prop`, `ds/no-utheme`, `ds/no-theme-override` and `ds/atomic-boundaries`                                                                             | none   |
| A page builder                      | Nothing builds pages. The review screen shows a candidate and takes a decision                                                                                                             | none   |
| Agents that can publish             | `canCall` and `toolGateway` refuse it, `publishWithApproval` needs an approval of the exact revision, and a test holds it (`docs/ai-operations.md`)                                        | none   |
| Tenant defined Tailwind class names | A theme is variables, written by the engine from tokens. A tenant writes no class                                                                                                          | none   |
| A new design editor                 | The review screen is a showcase and a contract test, not the production screen                                                                                                             | none   |
| Hundreds of new components          | Two since the start of this work: `PTextField` and `PThemeProvider`                                                                                                                        | none   |

If anything on this list appears later, remove it or take it to the owner.

## Before it is published

Needs a person. None of these can be done from the repository.

- [x] The owner and the design lead are named (Madhusudan, both roles), and `.github/CODEOWNERS` is turned on.
- [x] The RFC `docs/rfc/theme-contract-v1.md` is approved (2026-12-20, Madhusudan).
- [x] The 32 tenant matrix baselines are approved by the design lead (2026-12-20, Madhusudan).
- [ ] Branch protection lists the jobs, including `theme-engine`, `lighthouse`, `vulnerabilities`, `licences`, `sbom`, `secrets` and `codeql`. CodeQL needs code scanning enabled.
- [ ] The licence of `vaul-vue` and the MPL-2.0 and CC-BY-4.0 packages are reviewed (`docs/allowed-licences.json`).
- [ ] The runbook (`docs/theme-operations.md`) is read by whoever is on call, and the alert owners are named (`docs/observability.md`).
- [ ] The pilot with a real tenant is done, and the usability test of the documents (`docs/pilot-record.md`).
- [x] The release workflow has run on `main` (2026-12-20, commit `317a5b6`), with the SBOM made and attached to a release for each package and the attestation made. The packages were published at the versions above; the Release run's log says "Successfully published" for all five.

## Sign-off

| Role                | Name       | Date |
| ------------------- | ---------- | ---- |
| Design system owner | Madhusudan |      |
| Design lead         | Madhusudan |      |

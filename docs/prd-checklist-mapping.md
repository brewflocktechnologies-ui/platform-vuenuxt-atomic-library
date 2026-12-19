# PRD release checklist: where each item is checked

The PRD ends with a 20-item release checklist. This page says, for each item, which job or which named person checks it. A job is in `.github/workflows/pr.yml` (or the nightly schedules) and in `docs/quality-gates.json`. A manual item has an owner role. **Status** is what is true today: `automated` means a job runs and passes, `manual: open` means a person still has to do it, `partly` means some of it runs.

| #   | PRD checklist item               | Evidence                                                                                                                | Status                                | Owner (role)                     |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------- |
| 1   | Token standard pinned            | `docs/rfc/theme-contract-v1.md`, and `dtcg: "2025.10"` in the artefact schema                                           | automated (schema test)               | Design system owner              |
| 2   | Canonical vocabulary approved    | RFC approval record                                                                                                     | manual: open (RFC not yet approved)   | Design system owner, design lead |
| 3   | Alias resolution safe            | Engine tests: alias cycles, depth, unknown references (`theme-engine` job)                                              | automated                             | Engine maintainers               |
| 4   | Unknown tokens visible           | The report's "unknown" section, tested in the engine (`theme-engine` job)                                               | automated                             | Engine maintainers               |
| 5   | Nuxt UI fallback tested          | Baseline fixture, failure injection in `nuxt-isolation`                                                                 | automated                             | Engine maintainers               |
| 6   | Light and dark audited           | `contrast` and `contrast-rendered`, both modes                                                                          | automated                             | Design lead                      |
| 7   | Contrast validation passes       | `contrast`, `contrast-rendered`. Waivers need approval                                                                  | partly: waivers not approved          | Design system owner, design lead |
| 8   | Asset intake hardened            | Hostile corpus for images, SVG, fonts and archives (`theme-engine` job)                                                 | automated                             | Engine maintainers               |
| 9   | Isolation passes                 | `nuxt-isolation`: one process and four, 1,000 interleaved requests, three seeds                                         | automated                             | Platform team                    |
| 10  | Cache identity tenant-safe       | `x-theme-key`, `Vary`, and cache headers asserted in `nuxt-isolation`                                                   | automated                             | Platform team                    |
| 11  | Four wrapper APIs typed          | `api-report` job and `components.json` (`docs` job)                                                                     | automated                             | Kit maintainers                  |
| 12  | Storybook matrix exists          | `browser-checks` (tenant matrix) and the nightly all-stories run                                                        | automated                             | Kit maintainers                  |
| 13  | Unit and interaction tests pass  | `test`, `stories`                                                                                                       | automated                             | Kit maintainers                  |
| 14  | Browser end-to-end passes        | `nuxt-browser`                                                                                                          | automated                             | Platform team                    |
| 15  | Visual diffs reviewed            | `visual` job. The 32 tenant baselines need design-lead approval                                                         | manual: open (baselines not approved) | Design lead                      |
| 16  | Manual accessibility review done | `docs/accessibility-release-checklist.md`, a named reviewer, screen reader pass                                         | manual: open                          | Design lead                      |
| 17  | Performance budgets pass         | `bundle-size` (kit 45 kB, engine 8 kB, module 2 kB), `lighthouse`, theme switch in `browser-checks`                     | automated                             | Platform team                    |
| 18  | Field RUM dashboard exists       | The helper is built (`platformTheme.vitals`). The dashboard and its owner do not exist yet. See `docs/observability.md` | manual: open (no owner, no dashboard) | Design system owner              |
| 19  | Publish and rollback rehearsed   | Plan 2, Step 08 drill record                                                                                            | manual: open until Step 08            | Platform team                    |
| 20  | AI permissions scoped            | Plan 2, Step 09 permission test                                                                                         | manual: open until Step 09            | Platform team                    |

Role names stand for the people to be named in `.github/CODEOWNERS` (decision C3 in `docs/governance.md`). Until they are named, "owner" means the design system owner, who decides who does the work.

## Supply chain and security (beyond the PRD list)

Vulnerabilities, licences, the bill of materials, secrets and code scanning are gates in their own right. See `docs/supply-chain.md`.

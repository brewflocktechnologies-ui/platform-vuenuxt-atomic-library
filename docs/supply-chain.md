# Supply chain and security checks

What runs, when, and what blocks. Every check is a job in `.github/workflows/pr.yml` and a line in `docs/quality-gates.json`. Advisory checks also run every night in `security-nightly.yml`, because advisories appear without a code change.

| Check                      | Command or tool                                               | Blocks when                                                                                       |
| -------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Advisories (pnpm)          | `pnpm audit:check` (`scripts/audit-check.mjs`)                | A high or critical advisory reaches a **published** package. Private apps are listed, not blocked |
| Advisories (OSV)           | osv-scanner on `pnpm-lock.yaml`, then `scripts/osv-check.mjs` | A score of 7 or more with a fix, unless in `docs/osv-exceptions.json`                             |
| Licences                   | `pnpm licences:check` (`scripts/licence-check.mjs`)           | A production dependency with a licence not in `docs/allowed-licences.json`                        |
| Software bill of materials | `pnpm sbom` (`scripts/sbom.mjs`)                              | The file cannot be made. The release attaches one CycloneDX file to each package's release        |
| Secrets                    | gitleaks (`.gitleaks.toml`), in CI and in the pre-push hook   | A secret-shaped value in a commit                                                                 |
| Code scanning              | CodeQL, `security-extended`                                   | A high severity alert                                                                             |
| Pinned actions             | Renovate `helpers:pinGitHubActionDigests`                     | Not a gate: Renovate opens one weekly pull request that pins and updates                          |
| Lockfile                   | `pnpm install --frozen-lockfile`                              | The lockfile and `package.json` disagree                                                          |

## Why published packages are the line

`pnpm audit` reports everything in the workspace, including the Nuxt fixture app's build tooling. A vulnerable build tool in a private test app does not reach anyone who installs the kit. The audit check therefore blocks on what a published package depends on, and lists the rest in the job summary so it is still seen. On 2026-12-19 the list was 14 advisories in `tar`, all reached through the fixture's `nitropack` build chain.

## Exceptions

An exception has a reason, a date and an owner. It expires: after the date the check fails again. Put it in `docs/audit-exceptions.json`, `docs/osv-exceptions.json` or `docs/allowed-licences.json`. The goal is an empty list.

## Open items for people

- `vaul-vue` (a dependency of `@nuxt/ui`, used by the drawer) declares no licence and ships no licence file. It is listed as an exception with no reviewer. Someone who owns legal review needs to decide: ask the maintainers for a licence, or stop using the drawer.
- `lightningcss` is MPL-2.0 and `caniuse-lite` is CC-BY-4.0. Both are on the allow list with a note. Confirm that is acceptable.
- CodeQL runs on every pull request and on `main`. If the job fails with a message that code scanning is not available, a repository admin has to enable it.
- A secret scan before a push needs `gitleaks` installed on the developer's machine. Without it the hook says so and CI scans anyway.

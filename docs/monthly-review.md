# Monthly review (30 minutes)

Run by the design system owner with the design lead. The `Monthly metrics` workflow has already opened the issue "Design system review YYYY-MM" with the numbers. Notes go in that issue.

1. **Numbers (5 min).** Read the issue: share of UI built from the kit, exceptions, unapproved contrast waivers, components by lifecycle. Anything off target gets an owner and a date. See `docs/metrics.md`.
2. **Proposals (10 min).** Go through open `component-proposal` and `tokens` issues. Accept, ask for changes, or decline with the reason on the issue. Accepted ones start as `alpha`.
3. **Exceptions (5 min).** Read the `ds-exception` list (`pnpm ds:exceptions`). Each one is either turned into a proposal (the kit lacks something), fixed in the app, or kept with a reason. More than 10 in an app blocks its pull requests.
4. **Accessibility (3 min).** Open `a11y` issues. A serious or critical one is fixed before the next release. Unapproved contrast waivers (`approvedBy: null`) are approved or the colour is fixed.
5. **Deprecations (3 min).** Anything deprecated for at least one minor release and 30 days can be removed in the next major. Anything the app still uses gets a migration owner.
6. **Nuxt UI (2 min).** Result of the upgrade check (`Nuxt UI upgrade check` workflow). A Nuxt UI upgrade is a minor kit release once parity and visual tests pass.
7. **Rollback drill (each quarter).** Run `node scripts/rollback-drill.mjs --write` and commit the record in `docs/drills/`. It must pass in under 5 minutes, and the audit log in the record must show every step. See `docs/theme-operations.md`.
8. **Drift (2 min).** Open `token-drift` issues. The repository is the source of truth: fix the design tool or open a token pull request.

Close the issue with a list of decisions and who does what.

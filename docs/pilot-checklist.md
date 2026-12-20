# Pilot with a real tenant: checklist

Written for: the design system owner and the person who looks after the tenant. It closes the box "Pilot tenant published, shown on the fixture, rolled back and published again, with timings recorded" in `plan/10`. A dry run on the fixture app is already recorded in `docs/pilot-record.md`.

## Pick the tenant

- [ ] One tenant, or an internal product that behaves like one, with a person there who can answer questions about the brand.
- [ ] They agree to be live for a month, and to tell us about any problem.
- [ ] They know a rollback is possible at any time and that it is not a failure.

## People for the run

Each role is a person who holds it (`docs/theme-operations.md`, "Who may do what"). One person may hold several roles for the pilot, but the approver and the publisher should not be the person who submitted the package if the tenant is marked high risk.

| Role       | Name | Where                      |
| ---------- | ---- | -------------------------- |
| Submitter  |      |                            |
| Approver   |      |                            |
| Publisher  |      |                            |
| Rollbacker |      |                            |
| On call    |      | `docs/on-call-handover.md` |

## Before the run

- [ ] The tenant's package is a folder or zip as described in `docs/tenant-onboarding.md`. Their files, not ours.
- [ ] The theme store the app really uses is set up and passes `storeConformance` (`docs/theme-operations.md`, "The store").
- [ ] The app has the Nuxt module, `resolveTenant` reads a source the visitor cannot choose, and `eventSalt` is the same on every server (`docs/theming-nuxt.md`).
- [ ] Events and alerts go somewhere a person sees (`docs/observability.md`). If nobody receives them yet, say so in the record.
- [ ] The caching in front of the app keeps themed pages to 60 seconds at most, so a rollback shows quickly.
- [ ] Someone can run `theme-engine rollback` and has done it once in the drill (`node scripts/rollback-drill.mjs`).

## The run, with times

Start a clock for each stage. Count people and waiting, not only the commands. Write the times and every question the tenant asked in the table in `docs/pilot-record.md`, section 2.

1. [ ] **Validate** the package: `theme-engine validate <folder>`.
2. [ ] **Read the report** with the tenant (`theme-engine report <folder>`). Agree every warning.
3. [ ] **Review the mappings** if the tenant named their tokens differently. A person confirms each one.
4. [ ] **Put** the package in the store. Copy the revision it prints.
5. [ ] **Approve** the exact revision (a person, not a script).
6. [ ] **Publish** it.
7. [ ] **Look at the page** on the real app with the tenant's host. Check light and dark, the logo and the font. `theme-engine check` is not a person looking, so a person looks too.
8. [ ] **Roll back** and confirm the previous look (or the baseline) is back and `check` is green.
9. [ ] **Publish again** and confirm.

## Go and no-go

Stop and roll back if any of these happen:

- `theme.degraded` events for the tenant are more than 1% of requests for 10 minutes.
- The tenant reports unreadable text, a missing logo or a layout that jumps.
- `check` fails after a publish.

Roll back first, then investigate (`docs/theme-operations.md`).

## Keep it live for a month

- [ ] Read the dashboard and any alert each week.
- [ ] Write down every rollback and its cause. **A rollback caused by the library counts against calling the release 1.0** (`docs/theming-release.md`).
- [ ] After the month, fix the documents from the questions, and put the questions in the monthly review (`docs/monthly-review.md`).

## Done when

- [ ] The run is timed and written in `docs/pilot-record.md`.
- [ ] The tenant is live and has said it looks right.
- [ ] The documents are corrected from what was learned.
- [ ] The box in `plan/10` is ticked.

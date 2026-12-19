# Pilot record

The pilot has two parts. The first is a **dry run** with an internal tenant, which is done and recorded below. The second is a **pilot with a real tenant**, and the usability test of the documents. Both need people and are not done.

## 1. Dry run with an internal tenant (2026-12-19)

The tenant is the `northstar` fixture (`packages/theme-engine/fixtures/northstar`): a brand colour, a font choice and a logo. It behaves like a real tenant, and it is not one. Nobody outside the project took part, so no tenant asked a question.

Run with `node scripts/pilot-run.mjs` against the built Nuxt fixture app (`pnpm --filter nuxt-fixture build:app` first). It is also run by the `nuxt-isolation` job, in `apps/nuxt-fixture/tests/rollback.spec.ts`. Every stage is the real `theme-engine` command with the file store, as the person in the second column would type it. The ids after `--actor` and `--approved-by` are made up for the run.

| Stage                                               | Who             | Command                                                                                                                     | Exit | Time   |
| --------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------- | ---- | ------ |
| Validate the package                                | tenant designer | `theme-engine validate <repo>/packages/theme-engine/fixtures/northstar`                                                     | 0    | 518 ms |
| Read the report                                     | mapper          | `theme-engine report <repo>/packages/theme-engine/fixtures/northstar`                                                       | 0    | 541 ms |
| Store revision 1 (the package in the other density) | submitter       | `theme-engine put <work>/package-1 --store <work>/store --actor pilot-submitter`                                            | 0    | 542 ms |
| Store the pilot revision                            | submitter       | `theme-engine put <repo>/packages/theme-engine/fixtures/northstar --store <work>/store --actor pilot-submitter`             | 0    | 537 ms |
| Publish revision 1                                  | publisher       | `theme-engine publish northstar <revision 1> --store <work>/store --approved-by pilot-approver --actor pilot-publisher`     | 0    | 535 ms |
| Publish the pilot revision                          | publisher       | `theme-engine publish northstar <pilot revision> --store <work>/store --approved-by pilot-approver --actor pilot-publisher` | 0    | 510 ms |
| Look at the page on the fixture                     | publisher       | `theme-engine check northstar --store <work>/store --actor pilot-publisher --url http://<app> --host northstar.localhost`   | 0    | 680 ms |
| Roll back                                           | rollbacker      | `theme-engine rollback northstar --store <work>/store --actor pilot-rollbacker`                                             | 0    | 629 ms |
| Look at the page after the rollback                 | publisher       | the same check                                                                                                              | 0    | 534 ms |
| Publish the pilot revision again                    | publisher       | the same publish                                                                                                            | 0    | 476 ms |
| Look at the page again                              | publisher       | the same check                                                                                                              | 0    | 508 ms |
| Read the audit log                                  | auditor         | `theme-engine audit northstar --store <work>/store`                                                                         | 0    | 453 ms |

All twelve stages did what they should. The commands took 6.5 seconds in all. This number says nothing about how long a pilot takes. The time that matters is the people: reading the report, the review, the approval, the wait for a cache. None of that is measured here. Write the real times in the table in section 2.

### What the dry run showed about the documents

These are things noticed while running the commands, not questions from a tenant. Each is now covered in `docs/tenant-onboarding.md` or `docs/theme-operations.md`; check that they are when the documents are next changed.

- `put` prints the revision in a sentence (`Stored northstar at revision ...`). `publish` needs that revision. A person has to copy it.
- `check` needs the address of the app and a host name that the app maps to the tenant (the fixture uses `<tenant>.localhost`). A real app has its own mapping, and the person who runs the check has to know it.
- The ids after `--actor` and `--approved-by` are free text. The command does not know who anyone is. The service that holds the people has to check that the person is who they say, and `docs/governance.md` has to say who may hold which role.
- Every command prints a note when no salt is set. It is right to say so, and it is noise in a drill. Set `THEME_EVENT_SALT`.
- The page check proves that the stylesheet and the files are served for the revision. It is not a person looking at the page. The first real publish should be looked at.

## 2. Pilot with a real tenant (not done)

To do, with the people named in the decisions of `docs/governance.md`:

1. Pick one tenant, or an internal product that behaves like one.
2. Run the whole path with their files: validate, read the report, review the mappings, approve, publish to the store, look at their page on the app, roll back, publish again.
3. Time each stage in the table below, and write down every question the tenant asked that the documents did not answer. Fix the documents, then add the questions to the next monthly review (`docs/monthly-review.md`).
4. Keep the pilot tenant live for a month. A rollback caused by the library counts against calling the release 1.0 (`docs/theming-release.md`).

| Stage                | Who | Time (people and waiting included) | Questions asked |
| -------------------- | --- | ---------------------------------- | --------------- |
| Validate the package |     |                                    |                 |
| Read the report      |     |                                    |                 |
| Review the mappings  |     |                                    |                 |
| Approve              |     |                                    |                 |
| Publish              |     |                                    |                 |
| Look at the page     |     |                                    |                 |
| Roll back            |     |                                    |                 |
| Publish again        |     |                                    |                 |

## 3. Usability test of the documents (not done)

Someone who did not build the system onboards a second tenant from `docs/tenant-onboarding.md`, `docs/theme-operations.md` and `docs/theming-nuxt.md` alone, without asking anyone. If they need help, the documents are not finished. Write down where they stopped and what they asked, and fix those places. Record the date, who did it, how long it took and what was changed.

| Date | Who | Tenant | Time | Where they needed help | What was changed |
| ---- | --- | ------ | ---- | ---------------------- | ---------------- |
|      |     |        |      |                        |                  |

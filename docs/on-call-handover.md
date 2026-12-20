# On call for a theme problem: handover

Written for: the person who is on call. It is meant to be read once, then kept open when something goes wrong. The full runbook is `docs/theme-operations.md`. This page closes the box "Runbook reviewed by whoever will be on call" in `plan/08`, once that person has read the runbook and signed below.

## What you are on call for

A tenant's look is wrong or missing on a live page: wrong colours, no logo, a jumping layout, a font that does not load, or the baseline Nuxt UI look where the brand should be.

You are **not** on call for a component bug, a tenant's request for a new look, or the platform service's own outage. Pass those on (see "Who to tell").

## First five minutes

**Roll back first. Investigate second.**

1. Find the tenant id and what the page looks like now.
2. Roll back (you need the rollbacker or publisher role):
   ```
   theme-engine rollback <tenant> --store <store>
   ```
   It moves the pointer to the previous revision after checking it. If it says `no-previous` there is nothing to go back to: publish a fixed revision, or take the tenant to the baseline look.
3. Check it:
   ```
   theme-engine check <tenant> --store <store> --url <app url> --host <tenant host>
   ```
   Read each line. Then open the page yourself.
4. Tell the tenant their previous theme is back.
5. The target is **5 minutes from deciding to healthy**. If a cache in front of the app keeps the old page, that is the delay (`docs/theme-operations.md`, "Rolling back").

## Then find out why

- `theme-engine audit <tenant> --store <store>`: who did what and when. Refusals are in it too.
- The events for the tenant's hash (`docs/observability.md`): `theme.degraded` with a `reason`, `theme.rollback`, errors from the store.
- The revision that was bad. **Never edit it.** Fix the package, compile, store it as a new revision, get it approved and publish.

## Commands you will use

| What                    | Command                                                                 |
| ----------------------- | ----------------------------------------------------------------------- |
| Roll back               | `theme-engine rollback <tenant> --store <store> [--to <revision>]`      |
| Health check            | `theme-engine check <tenant> --store <store> --url <url> --host <host>` |
| Audit log               | `theme-engine audit <tenant> --store <store> [--json]`                  |
| Practise on the fixture | `node scripts/rollback-drill.mjs` (repository root)                     |

## Who to tell

| Situation                                    | Tell                                                           |
| -------------------------------------------- | -------------------------------------------------------------- |
| A rollback was needed                        | The design system owner (Madhusudan)                           |
| The library caused it (a bug, a bad compile) | The design system owner, with the audit lines and the revision |
| The theme store is failing                   | Whoever runs the platform service                              |
| A tenant wants something that is not allowed | The design system owner (an RFC, not a pull request)           |

## Know before you start

- Alerts are not wired to a person yet. Nobody is paged until the owners in `docs/observability.md` are named, so you will usually hear from the tenant or from a dashboard.
- The audit log is append only. It is not signed, so it is not tamper evident.
- The health check is not a person looking. Look at the page.
- The runbook says what to do if a revision's font is missing, the logo is missing or the contrast fails.

## Practice

Once a quarter, and before you take the first shift, run the drill: `node scripts/rollback-drill.mjs`. It publishes two revisions on the fixture app, breaks the second, fails the check, rolls back and passes the check.

## Sign-off

By signing, you say you have read `docs/theme-operations.md` and this page, run the drill once, and can run a rollback on your own.

| Name                                   | Role    | Read the runbook | Ran the drill  | Date       |
| -------------------------------------- | ------- | ---------------- | -------------- | ---------- |
| Madhusudan (interim, named 2026-12-20) | On call | Yes              | Yes (see note) | 2026-12-20 |

Gaps you found in the runbook while reading it go in the pull request that adds your signature.

Note on the 2026-12-20 sign-off: Madhusudan read `docs/theme-operations.md` and this page and asked for the sign-off to be recorded. The drill was run for them in the same session (`node scripts/rollback-drill.mjs`, passed, 1.6 seconds) and its result was shown to them; they did not type the commands themselves. A first hands-on rollback by the person on call is still worth doing the next time the drill is due (see `docs/monthly-review.md`).

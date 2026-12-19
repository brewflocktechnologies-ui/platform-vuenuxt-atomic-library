# Theme operations

How a tenant's theme gets from a compiled file to a reader's screen, who may do each step, and what to do when it goes wrong. For the people who run the platform service and for whoever is on call.

This repository does not run the platform's ingestion service, approval screens or access control. It provides the rules and the tools they use: the lifecycle, the role matrix, the store contract with a test suite any store must pass, the audit log format, and a command line that does the same things an operator or a service would.

## States

A revision (one compiled artefact, named by the hash of its content) goes through these states. `pnpm`-free: the rules are in `packages/theme-engine/src/lifecycle.ts` and tested in `tests/lifecycle.test.ts`.

```
draft -> parsed -> mapped -> policy-checked -> previewed -> approved -> published -> monitored -> deprecated
```

- `mapped` may be skipped when the tenant already uses the platform's names.
- `policy-checked` needs a passing validation report **for this revision**.
- If the artefact changes after `policy-checked`, the revision goes back to `parsed` and its approval is gone. A new compile is a new revision with its own record.
- `approved` and `published` need a second person when the tenant is marked high risk: the person who submitted may not approve, and the person who approved may not publish.
- `published` needs an approval of this exact revision.
- `deprecated` never removes a revision. Old revisions stay readable, so a rollback to them works.

## Who may do what

The matrix is `packages/theme-engine/src/roles.json`. The service imports `authorize(role, action)` from the engine so there is one matrix. A role is not a person: a person can hold more than one, except where the high risk rule says otherwise.

| Role       | Moves a theme into                        | Commands                                     |
| ---------- | ----------------------------------------- | -------------------------------------------- |
| submitter  | parsed, policy-checked, previewed         | `put`                                        |
| mapper     | parsed, mapped, policy-checked, previewed | `put`                                        |
| approver   | previewed, approved, deprecated           | `read-audit`                                 |
| publisher  | published, monitored, deprecated          | `publish`, `rollback`, `check`, `read-audit` |
| rollbacker | nothing                                   | `rollback`, `check`, `read-audit`            |
| auditor    | nothing                                   | `check`, `read-audit`                        |

## The store

A store keeps artefacts, their files, one pointer for each tenant, and the audit log (`ThemeStore` in `packages/theme-engine/src/store.ts`). The rules every store must keep:

- A revision is written once. Writing the same bytes again does nothing. Writing other bytes under the same revision is an error.
- The pointer changes only with a compare and set: the writer says which revision it expects to replace. Two publishers cannot overwrite each other silently.
- The pointer keeps the last 10 earlier revisions, newest first. The newest earlier one is the last known good revision the Nuxt module falls back to.
- A reader sees a whole artefact or none, never a part.
- The audit log only grows.

`FileThemeStore` (a folder) is the reference store. The service's own store runs the same suite in its own tests:

```ts
import { storeConformance } from '@brewflocktechnologies-ui/theme-engine'

for (const c of storeConformance(async () => ({ store: new MyStore(), cleanup }))) it(c.name, c.run)
```

A store that fails the suite is not a store.

## Publishing

```
theme-engine put <package folder> --store <store>                       compile and store a revision (does not publish)
theme-engine publish <tenant> <revision> --store <store> --approved-by <id> [--actor <id>] [--high-risk] [--canary 5]
theme-engine check <tenant> --store <store> --url <app url> [--host <tenant host>] [--rollback]
```

`publish` does these in order, and stops at the first failure (each failure is written to the audit log):

1. The role may publish. For a high risk tenant the approver is another person.
2. The stored artefact is read again: its shape, its content hash, and every stored file against the hash it lists.
3. Today's rules are applied again: contrast in both modes and the size of the stylesheet. A different day can have different rules.
4. The pointer moves with one compare and set.
5. The audit line is written with the revision, the actor, the approver, the hashes, and the hash of the validation report. If the line cannot be written the pointer is moved back.
6. A `theme.published` event is sent.

**Always follow a publish with `check`.** It asks the running app for the tenant's page and confirms: the page renders this revision, the app did not fall back, the stylesheet matches its integrity value, every stored file is served with the bytes the artefact lists, and the contrast and size rules pass. `check --rollback` rolls back when a check fails.

**Canary.** `--canary 5` leaves the pointer alone and records that 5% of sessions should get the new revision (1 to 50). `pickRevision(tenantId, pointer, sessionId)` chooses by a hash of the session id, so one session keeps one revision. **The Nuxt module does not read the canary yet.** An app that wants it calls `pickRevision` in its own `themeSource.getPointer`. Use a session id, never a user id.

## Rolling back

```
theme-engine rollback <tenant> --store <store> [--to <revision>]
theme-engine check <tenant> --store <store> --url <app url> --host <tenant host>
```

`rollback` moves the pointer to the previous revision (or to the one named with `--to`), after checking that revision as `publish` does. The revision it leaves is **not** kept as a rollback target, so a second rollback does not return to the bad one. It writes a `theme.rollback` event and an audit line. The command takes under a second.

**The time target is 5 minutes from deciding to healthy.** The command is a small part of it. The rest is people, and the time until readers stop getting the old page. The Nuxt module reads the pointer on every request and does not cache it. A shared cache in front of the app (a CDN, a reverse proxy) does cache pages: for themed pages keep its lifetime to 60 seconds or less, or the rollback is not complete until it expires.

The drill (`node scripts/rollback-drill.mjs --write`) runs the whole sequence against the fixture app: publish A, publish B, lose B's font, the check fails, roll back, the check passes. The record is in `docs/drills/`. Run it each quarter (it is on the monthly review list) and after changing the store or the pointer code.

## The audit log

One JSON object a line, append only, failed attempts included. Read it with:

```
theme-engine audit <tenant> --store <store> [--json]
```

A line has: `time`, `tenant` (a salted hash, the folder name holds the real id), `revision`, `action` (`put`, `publish`, `rollback`, `check`), `actor` (an opaque id and a role), `result` (`ok`, `refused` for a rule or a role, `failed` for something that did not work), and a short `reason` code on a refusal or failure. A publish also holds the source and artefact hashes, the validation report hash, the approver, any mapping decisions (id, the tenant's token path, the platform path, who decided), and the versions of the model and prompt that suggested the mappings (empty until AI mapping exists).

It never holds token values, asset contents, addresses with query strings, email addresses or names. `makeAuditEvent` refuses to build a line that does.

## `theme.degraded`

The app got a request for a tenant and could not use the tenant's current revision. It served the last known good revision (`outcome: last-known-good`) or the baseline Nuxt UI look (`outcome: baseline`). The page worked. The `reason` is a code: `no-revision`, `not-found`, `invalid` (the artefact failed its checks), `store-failed` (the store errored or took longer than `readTimeoutMs`, 2 seconds by default). See `docs/observability.md` for the dashboards and the first questions to ask.

## A tenant's brand is wrong on screen right now

**Roll back first, investigate second.**

1. Run `theme-engine rollback <tenant> --store <store>` (as a rollbacker or publisher).
2. Run `theme-engine check ... --url ... --host ...` and read each line.
3. Tell the tenant the previous theme is back.
4. Then find out why: read the audit log (`theme-engine audit`), the events for the tenant's hash (`docs/observability.md`), and the stored revision that was bad. A bad revision is never edited. Fix the package, compile again, store it as a new revision, and go through approval again.

If there is no earlier revision, the command says so (`no-previous`). Publish a fixed revision, or point the tenant at the baseline by removing its pointer in the service's store.

## Who is on call

Not named yet. This is open work for the design system owner (`docs/governance.md`). Until it is named, a theme problem has no owner out of hours. The runbook above has not been reviewed by the person who will be on call.

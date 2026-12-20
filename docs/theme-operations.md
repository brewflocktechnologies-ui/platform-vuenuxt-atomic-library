# Theme operations

How a tenant's theme gets from a compiled file to a reader's screen, who may do each step, and what to do when it goes wrong. For the people who run the platform service and for whoever is on call.

This repository does not run the platform's ingestion service, approval screens or access control. It provides the rules and the tools they use: the lifecycle, the role matrix, the store contract with a test suite any store must pass, the audit log format, and a command line that does the same things an operator or a service would.

## States

A revision (one compiled artefact, named by the hash of its content) goes through these states. The rules are in `packages/theme-engine/src/lifecycle.ts` and tested in `tests/lifecycle.test.ts`.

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

| Role       | Moves a theme into                        | Commands                                |
| ---------- | ----------------------------------------- | --------------------------------------- |
| submitter  | parsed, policy-checked, previewed         | `put`                                   |
| mapper     | parsed, mapped, policy-checked, previewed | `put`                                   |
| approver   | previewed, approved, deprecated           | `audit`                                 |
| publisher  | published, monitored, deprecated          | `publish`, `rollback`, `check`, `audit` |
| rollbacker | nothing                                   | `rollback`, `check`, `audit`            |
| auditor    | nothing                                   | `check`, `audit`                        |

The matrix file calls the audit command `read-audit`; on the command line it is `theme-engine audit`.

**Where approval is recorded.** The command line has no `approve` command, because approving is a screen in the platform's own service, which this repository does not contain. What the command line does is take the approver's id at publish time (`publish ... --approved-by <id>`) and write it to the audit log. Give it the id of a person other than the one who ran `put`, as the high risk rule needs. The command does not check that the person really approved; the service that calls it must.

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

Every command that uses a store takes `--store <folder>`. **A store is just a folder.** It does not exist until `put` creates it, so for a first try, choose a new empty folder name. Three more options apply to all of them:

- `--actor <id>`: who is doing this. An opaque id, not an email address or a name. It goes in the audit log.
- `--role <role>`: act as another role. The default is the role the command needs, so most people leave it out.
- `--salt <text>`, or the `THEME_EVENT_SALT` variable: a secret that is mixed into the tenant's hash in the audit log, so the log shows a stable code for a tenant but not its name. The platform team sets it once for the real store and keeps it secret. Without it the commands print `Note: no --salt or THEME_EVENT_SALT, so the tenant hash in the audit log is not secret.` That is fine when you are only trying things out.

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

**A tenant is "high risk" only for the command it is given to.** The engine does not store a high risk mark for a tenant. `--high-risk` on `publish` turns the two-person rule on for that command, and the service that calls the engine is the one that must remember which tenants are high risk and pass the flag every time. A publish without the flag is not refused, even if the approver is the person who ran `put`. Which tenants are high risk is not decided (see `docs/governance.md`).

**Always follow a publish with `check`.** It asks the running app for the tenant's page and confirms: the page renders this revision, the app did not fall back, the stylesheet matches its integrity value, every stored file is served with the bytes the artefact lists, and the contrast and size rules pass. `check --rollback` rolls back when a check fails; the command acts as a publisher or rollbacker for that, so run it as one of those roles.

`check` needs an app that is running and reads the same store. `--url` is the app's address, for example `https://app.example.com`. `--host` is the tenant's own host name, the one the app uses to find the tenant, for example `acme.app.example.com`; it is optional, and only matters when the app chooses the tenant by host. If nothing is listening at the address, `check` prints `FAIL page: The page could not be requested: could not connect: nothing is listening at that address` and exits with code 1.

To try `check` without a real app, use the test app in `apps/nuxt-fixture`. It reads its themes from a folder, and it knows only four tenants (`northstar`, `trailhead`, `bloom`, `fontco`), each on a host like `northstar.localhost`, so it can show you the commands but cannot serve a new tenant's theme. From the repository root:

```
pnpm install
pnpm --filter nuxt-fixture build
# start the app on port 3999, reading themes from ./my-store
cd apps/nuxt-fixture
THEMES_DIR=../../my-store PORT=3999 HOST=127.0.0.1 node .output/server/index.mjs
# in a second terminal, from the repository root
node packages/theme-engine/bin/theme-engine.js put apps/nuxt-fixture/tenants/northstar --store my-store --actor you
node packages/theme-engine/bin/theme-engine.js publish northstar <revision from put> --store my-store --approved-by someone-else --actor you
node packages/theme-engine/bin/theme-engine.js check northstar --store my-store --url http://127.0.0.1:3999 --host northstar.localhost
```

(On Windows PowerShell set the variables first: `$env:THEMES_DIR='../../my-store'; $env:PORT='3999'; $env:HOST='127.0.0.1'`.) To see the whole sequence run for you, run the drill described below.

**Canary.** `--canary 5` leaves the pointer alone and records that 5% of sessions should get the new revision (1 to 50). `pickRevision(tenantId, pointer, sessionId)` chooses by a hash of the session id, so one session keeps one revision. **The Nuxt module does not read the canary yet.** An app that wants it calls `pickRevision` in its own `themeSource.getPointer`. Use a session id, never a user id.

## Rolling back

```
theme-engine rollback <tenant> --store <store> [--to <revision>]
theme-engine check <tenant> --store <store> --url <app url> --host <tenant host>
```

`rollback` moves the pointer to the previous revision (or to the one named with `--to`), after checking that revision as `publish` does. The revision it leaves is **not** kept as a rollback target, so a second rollback does not return to the bad one: it says `no-previous` and exits with code 1. This only stops a rollback from undoing itself. The bad revision stays in the store, and `publish` can still publish it by name, with no warning, so check the revision id before you publish. `rollback --to <revision>` refuses the revision that is already served (`invalid-input: That revision is the one already served.`). It writes a `theme.rollback` event and an audit line. The command takes under a second.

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

Madhusudan, the design system owner, is the interim on-call (named 2026-12-20, `docs/governance.md`). There is no rota yet, and nobody is paged: alerts are not wired to a person. A theme problem out of hours is seen only when someone looks. The runbook above has not been reviewed by the person on call; that happens when they sign `docs/on-call-handover.md`.

When someone takes the role, they read `docs/on-call-handover.md` with the design system owner, run the drill once, and sign the table at the end of that page. Only then is the runbook reviewed.

For questions about a rule (for example the 10 degree hue rule), or a tenant that cannot change its brand colour, the contact is the design system owner named in `docs/governance.md`.

# Observability

How to see what themes are doing in production, without recording anything about a person or a brand. The theme engine defines the events (`packages/theme-engine/src/events.ts`). The Nuxt module sends them to the app's own function. The app decides where they go.

## Turning events on

```ts
// server/theme-hooks.ts
export default defineThemeHooks({
  resolveTenant,
  themeSource,
  onThemeEvent: (event) => logger.info(event), // or an OpenTelemetry counter and histogram
})
```

```ts
// nuxt.config.ts
platformTheme: {
  eventSalt: process.env.THEME_EVENT_SALT, // the same secret on every server
}
```

Without `onThemeEvent` nothing is built and nothing is sent. Without `eventSalt` each server process makes its own random salt, so a tenant has a different pseudonym on each process and a trend over time is not possible. Set it in production.

## Events

| Event                       | When                                                                                              | Fields                                |
| --------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `theme.published`           | A revision was written to the theme store. Sent by the publisher (Plan 2, Step 08)                | tenant, revision, kitVersion          |
| `theme.resolved`            | A request got a theme                                                                             | tenant, revision, outcome, durationMs |
| `theme.resolve_duration_ms` | The same request, as a number for a histogram                                                     | tenant, revision, outcome, durationMs |
| `theme.cache_hit`           | A theme file was served from the stylesheet cache                                                 | tenant, revision                      |
| `theme.cache_miss`          | A theme file had to be built                                                                      | tenant, revision                      |
| `theme.degraded`            | The current revision was not used                                                                 | tenant, revision, outcome, reason     |
| `theme.error`               | The store failed or the revision was not valid                                                    | tenant, revision, outcome, reason     |
| `theme.rollback`            | A tenant's pointer was moved back to an earlier revision. Sent by the publisher (Plan 2, Step 08) | tenant, revision                      |

`outcome` is one of `current`, `last-known-good`, `baseline`, `error`. `reason` is a code, never text: `no-tenant`, `no-revision`, `not-found`, `invalid`, `store-failed`. `tenant` is `sha256(salt:tenantId)`, first 12 characters.

## What events never carry

Token values, colours, asset contents or addresses, form data, user identifiers, tenant names, email addresses, free text from a store. `makeThemeEvent` serialises each event and refuses to build one that holds a hex colour, a colour function, a URL with a query string, a query string or an email-shaped string. `packages/theme-engine/tests/events.test.ts` checks this, and `apps/nuxt-fixture/tests/isolation.spec.ts` checks the events a real server logs, under failure injection.

A tenant hash is a pseudonym, not anonymous data: someone with the salt and a list of tenant ids can reverse it. Keep the salt as secret as a database password, and do not put the hash on a public dashboard.

## Dashboards

Build these three first. Group each by tenant hash, kit version and revision.

1. **Resolution time.** Histogram of `theme.resolve_duration_ms`, p50 and p95. A rise means the theme store is slow.
2. **Fallback rate.** `theme.degraded` divided by `theme.resolved`, per tenant. Above 0 for more than a few minutes means a tenant is not getting its theme.
3. **Error rate.** `theme.error` per minute, split by `reason`. `store-failed` points at the store, `invalid` at a bad revision.

Also useful: cache hit ratio (`theme.cache_hit` over hits plus misses), and the count of `theme.published` and `theme.rollback` per day.

## Alerts

| Alert                      | Condition                                  | Owner       |
| -------------------------- | ------------------------------------------ | ----------- |
| Fallback rate high         | Over 1% for 10 minutes, for any tenant     | to be named |
| Errors from the store      | `store-failed` on more than 5% of requests | to be named |
| Resolution slow            | p95 over 100 ms for 10 minutes             | to be named |
| A revision was rolled back | Any `theme.rollback`                       | to be named |

Owners are not named yet. Until they are, nobody is paged: this is open work for the design system owner (see `docs/governance.md`). The thresholds are starting points. Change them after a month of real data.

## Field measurements (real readers)

A lab run is a regression guard. It does not say what people see. The kit measures real readers with an optional helper in the Nuxt module:

```ts
// nuxt.config.ts
platformTheme: {
  vitals: { endpoint: '/api/vitals' }, // empty (the default) means nothing is measured or sent
}
```

The helper loads the `web-vitals` library after the page is interactive and sends one small JSON message for each metric (LCP, INP, CLS) to your address. A message has the metric, its value and rating, the tenant hash, the theme revision, the kit version, the route pattern (`/inbox/:id`, never the address typed), and a device class (`phone`, `tablet`, `desktop`). It sends nothing for a page that has no tenant. The address must be a path on your site or an `https` address.

| Metric                          | Target at the 75th percentile | Where it is checked                              |
| ------------------------------- | ----------------------------- | ------------------------------------------------ |
| Largest Contentful Paint (LCP)  | 2.5 s or less                 | Field dashboard, per device class and per tenant |
| Interaction to Next Paint (INP) | 200 ms or less                | Field dashboard, per device class and per tenant |
| Cumulative Layout Shift (CLS)   | 0.1 or less                   | Field dashboard, per device class and per tenant |

Check the targets after each release of the kit and after a tenant's first theme. The field dashboard needs an owner and a place to send the messages. Neither exists yet.

## Support runbook: a tenant says their colours are wrong

1. Find the tenant's hash: compute `sha256(salt:tenantId)` and take 12 characters (`hashTenant` in the engine does it).
2. Look at the last hour of events for that hash.
3. Read the outcome:
   - `current`: the theme is being served. Compare the revision in the events with the revision the tenant expects. If it differs, the tenant's pointer is on another revision.
   - `last-known-good` with `invalid` or `not-found`: the current revision is bad. Roll back, or publish a fixed revision.
   - `baseline` with `no-revision` or `not-found`: the tenant has no usable revision. Publish one.
   - `error` with `store-failed`: the theme store failed. The page still worked with the baseline. Fix the store, then check the fallback rate returns to 0.
4. To roll back, use the rollback command from the publish and rollback runbook (Plan 2, Step 08 adds it). A rollback sends `theme.rollback`.
5. Confirm: `theme.resolved` shows `current` and `theme.degraded` stops.
6. Write down what happened in the design system issue tracker, without the tenant's colours or contact details.

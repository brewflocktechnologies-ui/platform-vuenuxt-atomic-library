---
'@brewflocktechnologies-ui/theme-engine': minor
'@brewflocktechnologies-ui/nuxt-theme': minor
---

Add theme events and a size limit for a tenant's stylesheet.

- theme-engine: `makeThemeEvent`, `hashTenant`, `privacyProblem` and the event and reason code lists. An event carries a salted tenant hash, the revision, the outcome and a duration, and is refused if it holds a colour, an address with a query string or an email. `compile` reports the gzipped size of a tenant's stylesheet as `report.cssGzipBytes` and fails with `css-too-large` above 12 KB.
- nuxt-theme: the `onThemeEvent` hook and the `eventSalt` option send one event per outcome. An optional `vitals: { endpoint }` option reports LCP, INP and CLS from real readers, with a hashed tenant, the revision, the route pattern and a device class. It is off unless an address is given.

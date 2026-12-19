import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { get, type Reply } from './support/http'
import { startServers, type Running } from './support/server'

/**
 * The central promise: for every request the server renders the tenant the host name maps to, and nothing of
 * any other tenant, however many requests are in flight. One mismatch fails the run.
 */
const TENANTS = ['northstar', 'trailhead', 'bloom', 'fontco'] as const
type Tenant = (typeof TENANTS)[number]
const HOSTS = [...TENANTS.map((t) => `${t}.localhost`), 'unknown.localhost']
const PATHS = ['/', '/slow', '/form', '/slow']

interface Revision {
  revision: string
  name: string
  density: string
  assetVersion: string
  logoUrl: string | null
}

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'))

/** Short hash used for the asset part of the cache key. The same function the module uses, by value. */
async function assetVersion(assets: unknown[]): Promise<string> {
  const { sha256Hex } = await import('@brewflocktechnologies-ui/theme-engine')
  return assets.length ? sha256Hex(JSON.stringify(assets)).slice(0, 8) : 'none'
}

async function revisionOf(
  dir: string,
  tenant: Tenant,
  which: 'pointer' | 'last-known-good',
): Promise<Revision> {
  const { revision } = readJson(join(dir, tenant, `${which}.json`))
  const a = readJson(join(dir, tenant, 'revisions', `${revision}.json`))
  const logo = (a.assets as Array<{ kind: string; path: string }>).find((x) => x.kind === 'logo')
  return {
    revision,
    name: a.name,
    density: a.density,
    assetVersion: await assetVersion(a.assets),
    logoUrl: logo ? `/_theme/${tenant}/${revision}/${logo.path}` : null,
  }
}

/** What a request for `host` must show, given what is in the folder right now. */
interface Expected {
  tenant: Tenant | null
  revision: string | null
  origin: 'current' | 'last-known-good' | 'baseline'
  key: (mode: 'light' | 'dark') => string
}

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Plan {
  host: string
  path: string
  mode: 'light' | 'dark' | null
  spoof: Record<string, string>
  query: string
}

function planRequests(seed: number, n: number): Plan[] {
  const rnd = mulberry32(seed)
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)] as T
  return Array.from({ length: n }, () => {
    const other = pick(TENANTS)
    const spoofKind = rnd()
    return {
      host: pick(HOSTS),
      path: pick(PATHS),
      mode: pick(['light', 'dark', null] as const),
      // Inputs the browser controls. The server must ignore all of them.
      spoof:
        spoofKind < 0.2
          ? { 'x-tenant': other }
          : spoofKind < 0.35
            ? { 'x-forwarded-host': `${other}.localhost` }
            : spoofKind < 0.45
              ? { forwarded: `host=${other}.localhost` }
              : {},
      query: spoofKind > 0.85 ? `?tenant=${other}` : '',
    }
  })
}

function check(
  plan: Plan,
  expected: Expected,
  reply: Reply,
  all: Record<Tenant, Revision[]>,
): string[] {
  const problems: string[] = []
  const where = `${plan.host}${plan.path}${plan.query} [${plan.mode ?? 'no cookie'}]`
  const mode = plan.mode ?? 'light'
  if (reply.status !== 200) return [`${where}: status ${reply.status}`]
  const html = reply.body
  const tag = /<html\b[^>]*>/.exec(html)?.[0] ?? ''

  if (reply.headers['x-theme-key'] !== expected.key(mode))
    problems.push(
      `${where}: x-theme-key ${reply.headers['x-theme-key']} is not ${expected.key(mode)}`,
    )
  const vary = String(reply.headers.vary ?? '')
  if (!/\bCookie\b/i.test(vary) || !/\bHost\b/i.test(vary))
    problems.push(`${where}: Vary is "${vary}"`)
  if (!new RegExp(`class="${mode}"`).test(tag))
    problems.push(`${where}: html class is not ${mode}: ${tag}`)
  if (
    (reply.headers['x-theme-source'] ?? 'current') !==
    (expected.origin === 'baseline' && expected.tenant === null ? 'current' : expected.origin)
  )
    problems.push(
      `${where}: x-theme-source ${reply.headers['x-theme-source']} for ${expected.origin}`,
    )

  if (expected.tenant && expected.revision) {
    if (!tag.includes(`data-theme-tenant="${expected.tenant}"`))
      problems.push(`${where}: wrong tenant attribute: ${tag}`)
    if (!tag.includes(`data-theme-revision="${expected.revision}"`))
      problems.push(`${where}: wrong revision attribute: ${tag}`)
    if (!html.includes(`href="/_theme/${expected.tenant}/${expected.revision}.css"`))
      problems.push(`${where}: its stylesheet is missing`)
  } else {
    if (/data-theme-tenant|data-theme-revision/.test(tag))
      problems.push(`${where}: a baseline page names a tenant: ${tag}`)
    if (html.includes('/_theme/')) problems.push(`${where}: a baseline page links theme files`)
  }

  // Nothing of any other tenant: no address, no revision, no name, no logo.
  for (const other of TENANTS) {
    if (other === expected.tenant) continue
    if (html.includes(`/_theme/${other}/`))
      problems.push(`${where}: contains an address of ${other}`)
    for (const r of all[other]) {
      if (html.includes(r.revision)) problems.push(`${where}: contains a revision of ${other}`)
      if (html.includes(`>${r.name}<`) || html.includes(`"${r.name}"`))
        problems.push(`${where}: contains the name of ${other}`)
    }
  }
  if (plan.path === '/slow' && !html.includes('Loaded: done'))
    problems.push(`${where}: the slow page did not finish`)
  return problems
}

interface RunOptions {
  seed: number
  total: number
  concurrency: number
  run: Running
  expectedFor: (host: string) => Promise<Expected>
  all: Record<Tenant, Revision[]>
  /** Called once, after this many requests have finished. */
  at?: { count: number; action: () => void | Promise<void> }
}

async function drive(o: RunOptions): Promise<string[]> {
  const plans = planRequests(o.seed, o.total)
  const failures: string[] = []
  let next = 0
  let done = 0
  let gate: Promise<void> | null = null
  const worker = async () => {
    for (;;) {
      if (gate) await gate
      const i = next++
      if (i >= plans.length) return
      const plan = plans[i]!
      const port = o.run.ports[i % o.run.ports.length]!
      const expected = await o.expectedFor(plan.host)
      const reply = await get(port, plan.host, `${plan.path}${plan.query}`, {
        ...(plan.mode ? { cookie: `p-mode=${plan.mode}` } : {}),
        ...plan.spoof,
      })
      failures.push(...check(plan, expected, reply, o.all))
      done++
      if (o.at && done === o.at.count) {
        // Nothing else is in flight while the folder changes, so each request has one right answer.
        gate = (async () => {
          await new Promise((r) => setTimeout(r, 300))
          await o.at!.action()
        })()
      }
    }
  }
  await Promise.all(Array.from({ length: o.concurrency }, worker))
  return failures
}

function expectedFrom(
  current: Record<Tenant, Revision>,
  overrides: Partial<
    Record<Tenant, { revision: Revision; origin: 'last-known-good' } | { origin: 'baseline' }>
  > = {},
) {
  return async (host: string): Promise<Expected> => {
    const tenant = (TENANTS as readonly string[]).find((t) => host === `${t}.localhost`) as
      Tenant | undefined
    if (!tenant)
      return {
        tenant: null,
        revision: null,
        origin: 'baseline',
        key: (m) => `baseline.baseline.${m}.none`,
      }
    const o = overrides[tenant]
    if (o?.origin === 'baseline')
      return {
        tenant,
        revision: null,
        origin: 'baseline',
        key: (m) => `baseline.baseline.${m}.none`,
      }
    const r = o ? o.revision : current[tenant]
    return {
      tenant,
      revision: r.revision,
      origin: o ? 'last-known-good' : 'current',
      key: (m) => `${tenant}.${r.revision}.${m}.${r.assetVersion}`,
    }
  }
}

async function load(dir: string) {
  const current = {} as Record<Tenant, Revision>
  const previous = {} as Record<Tenant, Revision>
  for (const t of TENANTS) {
    current[t] = await revisionOf(dir, t, 'pointer')
    previous[t] = await revisionOf(dir, t, 'last-known-good')
  }
  const all = Object.fromEntries(TENANTS.map((t) => [t, [current[t], previous[t]]])) as Record<
    Tenant,
    Revision[]
  >
  return { current, previous, all }
}

for (const processes of [1, 4]) {
  for (const seed of [11, 22, 33]) {
    test(`1,000 interleaved requests, seed ${seed}, ${processes} process${processes > 1 ? 'es' : ''}: no mismatch`, async () => {
      const run = await startServers({ count: processes })
      try {
        const { current, all } = await load(run.themesDir)
        const failures = await drive({
          seed,
          total: 1000,
          concurrency: 50,
          run,
          expectedFor: expectedFrom(current),
          all,
        })
        expect(failures.slice(0, 5), `${failures.length} mismatches`).toEqual([])
      } finally {
        await run.stop()
      }
    })
  }
}

test('inputs the browser controls cannot choose the tenant', async () => {
  const run = await startServers()
  try {
    const port = run.ports[0]!
    const cases: Array<[string, Record<string, string>, string]> = [
      ['northstar.localhost', { 'x-tenant': 'bloom' }, '/?tenant=bloom'],
      ['unknown.localhost', { 'x-tenant': 'bloom' }, '/?tenant=bloom'],
      ['unknown.localhost', { 'x-forwarded-host': 'bloom.localhost' }, '/'],
      [
        'unknown.localhost',
        { forwarded: 'host=bloom.localhost', 'x-original-host': 'bloom.localhost' },
        '/',
      ],
      ['northstar.localhost', { cookie: 'tenant=bloom; p-tenant=bloom; x-tenant=bloom' }, '/'],
    ]
    for (const [host, headers, path] of cases) {
      const body = (
        await get(port, host, '/__debug/theme' + path.replace(/^\/(?=\?)/, ''), headers)
      ).body
      const got = JSON.parse(body).tenantId
      expect(got, `${host} ${path} ${JSON.stringify(headers)}`).toBe(
        host === 'unknown.localhost' ? null : 'northstar',
      )
    }
  } finally {
    await run.stop()
  }
})

for (const processes of [1, 4]) {
  test(`a broken artefact falls back without touching other tenants (${processes} process${processes > 1 ? 'es' : ''})`, async () => {
    const run = await startServers({ count: processes })
    try {
      const { current, previous, all } = await load(run.themesDir)
      const dir = run.themesDir

      // Before: everything is normal.
      const before = await drive({
        seed: 5,
        total: 300,
        concurrency: 50,
        run,
        expectedFor: expectedFrom(current),
        all,
      })
      expect(before.slice(0, 5), `${before.length} mismatches before the change`).toEqual([])

      const degradedBefore = run.events().filter((e) => e.name === 'theme.degraded').length
      expect(degradedBefore, 'no fallback before anything is broken').toBe(0)

      // 1. northstar: its artefact and its last known good file cannot be read at all.
      rmSync(join(dir, 'northstar', 'revisions', `${current.northstar.revision}.json`))
      rmSync(join(dir, 'northstar', 'last-known-good.json'))
      // 2. bloom: its current artefact is changed, so its revision no longer matches its content.
      const file = join(dir, 'bloom', 'revisions', `${current.bloom.revision}.json`)
      const bloom = readJson(file)
      bloom.vars.shared['--ui-radius'] = '0rem'
      writeFileSync(file, JSON.stringify(bloom))

      const expected = expectedFrom(current, {
        northstar: { origin: 'baseline' },
        bloom: { origin: 'last-known-good', revision: previous.bloom },
      })
      const after = await drive({
        seed: 6,
        total: 600,
        concurrency: 50,
        run,
        expectedFor: expected,
        all,
      })
      expect(after.slice(0, 5), `${after.length} mismatches after the change`).toEqual([])

      // The fallbacks were reported, and the reports hold no tenant name, colour or address.
      const events = run.events()
      const degraded = events.filter((e) => e.name === 'theme.degraded')
      expect(degraded.length).toBeGreaterThan(0)
      expect(new Set(degraded.map((e) => e.outcome))).toEqual(
        new Set(['baseline', 'last-known-good']),
      )
      expect(new Set(degraded.map((e) => e.tenant)).size).toBe(2)
      expect(degraded.find((e) => e.outcome === 'last-known-good')).toMatchObject({
        reason: 'invalid',
      })
      expect(events.some((e) => e.name === 'theme.error')).toBe(true)
      const text = JSON.stringify(events)
      for (const forbidden of [
        'northstar',
        'bloom',
        'trailhead',
        'fontco',
        '#',
        'oklch',
        'http',
        '@',
        '?',
      ])
        expect(text, `an event contains "${forbidden}"`).not.toContain(forbidden)
      expect(
        events.every(
          (e) => typeof e.tenant === 'string' && /^[0-9a-f]{12}$/.test(e.tenant as string),
        ),
      ).toBe(true)

      // The broken revision's stylesheet is not served; the one bloom falls back to is.
      const port = run.ports[0]!
      expect(
        (await get(port, 'bloom.localhost', `/_theme/bloom/${current.bloom.revision}.css`)).status,
      ).toBe(404)
      expect(
        (await get(port, 'bloom.localhost', `/_theme/bloom/${previous.bloom.revision}.css`)).status,
      ).toBe(200)
      // The cache is reported: the first look at a stylesheet is a miss, the next one a hit.
      for (let n = 0; n < 2; n++)
        await get(
          port,
          'trailhead.localhost',
          `/_theme/trailhead/${current.trailhead.revision}.css`,
        )
      await get(port, 'northstar.localhost', `/_theme/northstar/${previous.northstar.revision}.css`)
      const cache = run.events().map((e) => e.name)
      expect(cache).toContain('theme.cache_hit')
      expect(cache).toContain('theme.cache_miss')

      // Another tenant's files are still there.
      expect(
        (
          await get(
            port,
            'trailhead.localhost',
            `/_theme/trailhead/${current.trailhead.revision}.css`,
          )
        ).status,
      ).toBe(200)
    } finally {
      await run.stop()
    }
  })
}

test('self-test: the checks do find a response that shows another tenant', async () => {
  const { appDir } = await import('./support/server')
  const { current, all } = await load(join(appDir, 'themes-data'))
  const plan: Plan = { host: 'northstar.localhost', path: '/', mode: 'light', spoof: {}, query: '' }
  const expected = await expectedFrom(current)('northstar.localhost')
  const n = current.northstar
  const b = current.bloom
  const good: Reply = {
    status: 200,
    headers: {
      'x-theme-key': `northstar.${n.revision}.light.${n.assetVersion}`,
      vary: 'Cookie, Host',
    },
    body: `<html class="light" data-theme-tenant="northstar" data-theme-revision="${n.revision}"><link href="/_theme/northstar/${n.revision}.css">`,
  }
  expect(check(plan, expected, good, all)).toEqual([])

  // Another tenant's page, and another tenant's cache key.
  const leaked: Reply = {
    ...good,
    headers: { ...good.headers, 'x-theme-key': `bloom.${b.revision}.light.${b.assetVersion}` },
    body: good.body.replace(/northstar/g, 'bloom').replace(n.revision, b.revision),
  }
  expect(check(plan, expected, leaked, all).length).toBeGreaterThanOrEqual(3)
  // The right page with one stray address of another tenant.
  const stray: Reply = {
    ...good,
    body: `${good.body}<img src="/_theme/bloom/${b.revision}/x.svg">`,
  }
  expect(check(plan, expected, stray, all).join('\n')).toContain('contains an address of bloom')
  // A shared cache that would not tell tenants apart.
  const noVary: Reply = { ...good, headers: { ...good.headers, vary: 'Accept-Encoding' } }
  expect(check(plan, expected, noVary, all).join('\n')).toContain('Vary is')
  // The wrong mode.
  expect(check({ ...plan, mode: 'dark' }, expected, good, all).join('\n')).toContain(
    'html class is not dark',
  )
})

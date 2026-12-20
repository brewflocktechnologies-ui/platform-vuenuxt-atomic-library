import { describe, expect, it } from 'vitest'
import {
  checkHealth,
  requestFailure,
  compile,
  compileToCss,
  publishAndVerify,
  publishTheme,
  rollbackTheme,
  sha256Hex,
  sha256Integrity,
  verifyStored,
  type AssetFile,
  type Deps,
  type Fetcher,
  type Person,
  type ThemeArtifact,
  type ThemeEvent,
  type ThemeStore,
} from '../src/index'
import { nodeFontReader } from '../src/node'
import { loadFixture } from './helpers'
import { MemoryThemeStore } from './memory-store'

const T = 'northstar'
const pat: Person = { id: 'pat', role: 'publisher' }
const ros: Person = { id: 'ros', role: 'rollbacker' }
const sam: Person = { id: 'sam', role: 'submitter' }
const SALT = 'test-salt'

/** Two revisions of one tenant: the same package in the other density. */
function revisions() {
  const build = (density?: 'compact' | 'comfortable') => {
    const files = loadFixture(T)
    if (density) {
      const m = JSON.parse(files['manifest.json'] as string)
      m.density = density
      files['manifest.json'] = JSON.stringify(m)
    }
    const r = compile(files, { fontReader: nodeFontReader })
    if (!r.ok) throw new Error(r.errors.map((e) => e.code).join())
    const assets: AssetFile[] = Object.entries(r.outputs).map(([name, bytes]) => ({
      name: name.replace(/^assets\//, ''),
      bytes,
    }))
    return { artifact: r.artifact, assets }
  }
  const a = build()
  const b = build(a.artifact.density === 'compact' ? 'comfortable' : 'compact')
  return { a, b }
}

/** Changes the vars of an artefact and gives it the revision its content now has, so it still verifies. */
function reissue(artifact: ThemeArtifact, change: (a: ThemeArtifact) => void): ThemeArtifact {
  const copy = JSON.parse(JSON.stringify(artifact)) as ThemeArtifact
  change(copy)
  const content = {
    contract: copy.contract,
    stage: copy.stage,
    density: copy.density,
    vars: copy.vars,
    assets: copy.assets,
    fonts: copy.fonts ?? [],
    icons: copy.icons ?? [],
  }
  copy.revision = sha256Hex(JSON.stringify(content)).slice(0, 16)
  return copy
}

async function setup(highRisk = false) {
  const { a, b } = revisions()
  const store = new MemoryThemeStore()
  await store.putArtifact(T, a.artifact, a.assets)
  await store.putArtifact(T, b.artifact, b.assets)
  const events: ThemeEvent[] = []
  const deps: Deps = {
    store,
    salt: SALT,
    now: () => new Date('2026-12-19T12:00:00Z'),
    onEvent: (e) => events.push(e),
    kitVersion: '0.3.0',
  }
  return { a, b, store, deps, events, highRisk }
}

const publish = (deps: Deps, revision: string, extra: Record<string, unknown> = {}) =>
  publishTheme(deps, { tenantId: T, revision, actor: pat, approvedBy: 'bea', ...extra })

describe('publishing', () => {
  it('moves the pointer, keeps the old revision for rollback, writes the audit line and sends the event', async () => {
    const { a, b, store, deps, events } = await setup()
    const first = await publish(deps, a.artifact.revision)
    expect(first).toMatchObject({ ok: true, canary: false })
    const second = await publish(deps, b.artifact.revision)
    expect(second).toMatchObject({ ok: true })
    expect(await store.getPointer(T)).toMatchObject({
      revision: b.artifact.revision,
      previous: [a.artifact.revision],
    })
    const audit = await store.readAudit(T)
    expect(audit.map((e) => [e.action, e.result, e.revision])).toEqual([
      ['publish', 'ok', a.artifact.revision],
      ['publish', 'ok', b.artifact.revision],
    ])
    expect(audit[1]).toMatchObject({
      actor: pat,
      approvedBy: 'bea',
      sourceHashes: { artifact: b.artifact.revision },
      time: '2026-12-19T12:00:00.000Z',
    })
    expect(audit[1]!.reportHash).toMatch(/^[0-9a-f]{16}$/)
    expect(events.map((e) => [e.name, e.revision, e.kitVersion])).toEqual([
      ['theme.published', a.artifact.revision, '0.3.0'],
      ['theme.published', b.artifact.revision, '0.3.0'],
    ])
  })

  it('carries the evidence it is given: source hash, mapping decisions, model and prompt versions', async () => {
    const { a, store, deps } = await setup()
    await publish(deps, a.artifact.revision, {
      sourceHash: 'sha256-AAAAAAAA',
      mappingDecisions: [
        { id: 'm1', source: 'brand.main', target: 'color.action.primary', decidedBy: 'mia' },
      ],
      model: { name: 'mapper', version: '2' },
      prompt: { name: 'map', version: '5' },
    })
    const [line] = await store.readAudit(T)
    expect(line).toMatchObject({
      sourceHashes: { source: 'sha256-AAAAAAAA', artifact: a.artifact.revision },
      mappingDecisions: [{ id: 'm1' }],
      model: { name: 'mapper', version: '2' },
      prompt: { name: 'map', version: '5' },
    })
  })

  it('refuses a role that may not publish, and records the refusal', async () => {
    const { a, store, deps, events } = await setup()
    const r = await publishTheme(deps, {
      tenantId: T,
      revision: a.artifact.revision,
      actor: sam,
      approvedBy: 'bea',
    })
    expect(r).toMatchObject({ ok: false, code: 'unauthorized' })
    expect(await store.getPointer(T)).toBeNull()
    expect(await store.readAudit(T)).toMatchObject([
      { action: 'publish', result: 'refused', reason: 'unauthorized', actor: sam },
    ])
    expect(events).toEqual([])
  })

  it('needs an approver, and a second person for a high risk tenant', async () => {
    const { a, deps } = await setup()
    expect(await publish(deps, a.artifact.revision, { approvedBy: '' })).toMatchObject({
      code: 'invalid-input',
    })
    expect(
      await publish(deps, a.artifact.revision, { approvedBy: 'pat', highRisk: true }),
    ).toMatchObject({
      ok: false,
      code: 'same-person',
    })
    expect(
      await publish(deps, a.artifact.revision, { approvedBy: 'pat', highRisk: false }),
    ).toMatchObject({ ok: true })
  })

  it('refuses a revision that is not stored, and writes a failed line', async () => {
    const { store, deps } = await setup()
    const r = await publish(deps, 'ffffffffffffffff')
    expect(r).toMatchObject({ ok: false, code: 'artifact-missing' })
    expect(await store.readAudit(T)).toMatchObject([
      { result: 'failed', reason: 'artifact-missing' },
    ])
  })

  it('refuses an artefact whose content no longer matches its revision', async () => {
    const { a, deps } = await setup()
    const damaged = new Proxy(deps.store, {
      get: (t, k, r) =>
        k === 'getArtifact'
          ? async (tenant: string, rev: string) => {
              const art = await t.getArtifact(tenant, rev)
              return (
                art && { ...art, density: art.density === 'compact' ? 'comfortable' : 'compact' }
              )
            }
          : Reflect.get(t, k, r),
    }) as ThemeStore
    expect(await publish({ ...deps, store: damaged }, a.artifact.revision)).toMatchObject({
      code: 'artifact-invalid',
      message: expect.stringContaining('revision does not match'),
    })
  })

  it('refuses a stored file that is missing or has other bytes than listed', async () => {
    const { a, deps } = await setup()
    expect(a.artifact.assets.length).toBeGreaterThan(0)
    const missing = new Proxy(deps.store, {
      get: (t, k, r) => (k === 'getAsset' ? async () => null : Reflect.get(t, k, r)),
    }) as ThemeStore
    expect(await publish({ ...deps, store: missing }, a.artifact.revision)).toMatchObject({
      code: 'asset-missing',
    })
    const other = new Proxy(deps.store, {
      get: (t, k, r) =>
        k === 'getAsset' ? async () => new Uint8Array([1, 2, 3]) : Reflect.get(t, k, r),
    }) as ThemeStore
    expect(await publish({ ...deps, store: other }, a.artifact.revision)).toMatchObject({
      code: 'asset-mismatch',
    })
  })

  it('asks again whether contrast still passes, with the rules of the day', async () => {
    const { a, store, deps } = await setup()
    // The primary colour becomes a very light one: text on it fails.
    const weak = reissue(a.artifact, (art) => {
      const ref = art.vars.light['--ui-primary'] as string
      const key = /var\((--ui-color-primary-\d+)\)/.exec(ref)![1]!
      const target = key in art.vars.shared ? art.vars.shared : art.vars.light
      target[key] = 'oklch(0.97 0.01 250)'
      if (key in art.vars.shared)
        for (const mode of ['light', 'dark'] as const) delete art.vars[mode][key]
    })
    await store.putArtifact(T, weak, a.assets)
    const r = await publish(deps, weak.revision)
    expect(r).toMatchObject({ ok: false, code: 'contrast-too-low' })
    expect(await store.getPointer(T)).toBeNull()
  })

  it('refuses a stylesheet over the size limit', async () => {
    const { a, store } = await setup()
    const fat = reissue(a.artifact, (art) => {
      // Random values do not compress, so this passes the 12 KB limit.
      for (let i = 0; i < 5000; i++)
        art.vars.shared[`--ui-test-${i}`] =
          `oklch(0.${parseInt(sha256Hex(`x${i}`).slice(0, 6), 16)} 0.${parseInt(sha256Hex(`y${i}`).slice(0, 5), 16)} ${i % 360})`
    })
    await store.putArtifact(T, fat, a.assets)
    expect(await verifyStored(store, T, fat.revision)).toMatchObject({
      ok: false,
      code: 'css-too-large',
    })
  })

  it('does not publish the revision that is already served', async () => {
    const { a, deps } = await setup()
    await publish(deps, a.artifact.revision)
    expect(await publish(deps, a.artifact.revision)).toMatchObject({
      ok: false,
      code: 'already-published',
    })
  })

  it('lets only one of two publishers win when they start from the same pointer', async () => {
    const { a, b, store, deps } = await setup()
    await publish(deps, a.artifact.revision)
    const c = reissue(b.artifact, (art) => {
      art.vars.shared['--ui-radius'] = '0.125rem'
    })
    await store.putArtifact(T, c, b.assets)
    const results = await Promise.all([
      publish(deps, b.artifact.revision),
      publish(deps, c.revision),
    ])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.find((r) => !r.ok)).toMatchObject({ code: 'conflict' })
    const failed = (await store.readAudit(T)).filter((e) => e.result === 'failed')
    expect(failed).toMatchObject([{ reason: 'conflict' }])
  })

  it('sends a share of sessions to a canary and leaves the pointer alone', async () => {
    const { a, b, store, deps, events } = await setup()
    await publish(deps, a.artifact.revision)
    events.length = 0
    const r = await publish(deps, b.artifact.revision, { canaryPercent: 5 })
    expect(r).toMatchObject({ ok: true, canary: true })
    expect(await store.getPointer(T)).toMatchObject({
      revision: a.artifact.revision,
      canary: { revision: b.artifact.revision, percent: 5 },
    })
    expect(events).toEqual([])
  })

  it('refuses a canary with nothing served yet, or a share out of range', async () => {
    const { a, b, deps } = await setup()
    expect(await publish(deps, a.artifact.revision, { canaryPercent: 5 })).toMatchObject({
      ok: false,
    })
    await publish(deps, a.artifact.revision)
    expect(await publish(deps, b.artifact.revision, { canaryPercent: 80 })).toMatchObject({
      ok: false,
    })
  })

  it('undoes the pointer when the audit line cannot be written', async () => {
    const { a, b, store, deps } = await setup()
    await publish(deps, a.artifact.revision)
    const failing = new Proxy(store, {
      get: (t, k, r) =>
        k === 'appendAudit'
          ? async (tenant: string, e: { result: string }) => {
              if (e.result === 'ok') throw new Error('disk full')
              return t.appendAudit(tenant, e as never)
            }
          : Reflect.get(t, k, r),
    }) as ThemeStore
    const r = await publish({ ...deps, store: failing }, b.artifact.revision)
    expect(r).toMatchObject({ ok: false, code: 'audit-failed' })
    expect((await store.getPointer(T))?.revision).toBe(a.artifact.revision)
  })

  it('does not let a failing event receiver break a publish', async () => {
    const { a, deps } = await setup()
    const r = await publish(
      {
        ...deps,
        onEvent: () => {
          throw new Error('receiver down')
        },
      },
      a.artifact.revision,
    )
    expect(r.ok).toBe(true)
  })
})

describe('rolling back', () => {
  async function published() {
    const s = await setup()
    await publish(s.deps, s.a.artifact.revision)
    await publish(s.deps, s.b.artifact.revision)
    s.events.length = 0
    return s
  }

  it('goes to the previous revision, writes the audit line and sends the event', async () => {
    const { a, b, store, deps, events } = await published()
    const r = await rollbackTheme(deps, { tenantId: T, actor: ros })
    expect(r).toMatchObject({ ok: true, from: b.artifact.revision, to: a.artifact.revision })
    expect((await store.getPointer(T))?.revision).toBe(a.artifact.revision)
    expect((await store.readAudit(T)).at(-1)).toMatchObject({
      action: 'rollback',
      result: 'ok',
      actor: ros,
      revision: a.artifact.revision,
    })
    expect(events).toMatchObject([{ name: 'theme.rollback', revision: a.artifact.revision }])
  })

  it('does not make the revision it left a target for the next rollback', async () => {
    const { deps } = await published()
    await rollbackTheme(deps, { tenantId: T, actor: ros })
    expect(await rollbackTheme(deps, { tenantId: T, actor: ros })).toMatchObject({
      ok: false,
      code: 'no-previous',
    })
  })

  it('can go to a chosen stored revision', async () => {
    const { a, b, deps } = await published()
    expect(
      await rollbackTheme(deps, { tenantId: T, actor: pat, to: a.artifact.revision }),
    ).toMatchObject({ ok: true })
    // Rolling forward to the revision that was left is allowed when chosen on purpose.
    expect(
      await rollbackTheme(deps, { tenantId: T, actor: pat, to: b.artifact.revision }),
    ).toMatchObject({ ok: true })
  })

  it.each([
    ['a role that may not roll back', { actor: sam }, 'unauthorized'],
    ['a revision that is not stored', { actor: ros, to: 'ffffffffffffffff' }, 'artifact-missing'],
    ['the revision already served', { actor: ros, to: 'current' }, 'invalid-input'],
  ])('refuses %s', async (_n, extra, code) => {
    const s = await published()
    const to =
      (extra as { to?: string }).to === 'current'
        ? s.b.artifact.revision
        : (extra as { to?: string }).to
    const r = await rollbackTheme(s.deps, {
      tenantId: T,
      actor: (extra as { actor: Person }).actor,
      ...(to && { to }),
    })
    expect(r).toMatchObject({ ok: false, code })
    expect((await s.store.getPointer(T))?.revision).toBe(s.b.artifact.revision)
    expect((await s.store.readAudit(T)).at(-1)).toMatchObject({ action: 'rollback', reason: code })
  })

  it('says so when nothing is published, or there is nothing earlier', async () => {
    const s = await setup()
    expect(await rollbackTheme(s.deps, { tenantId: T, actor: ros })).toMatchObject({
      code: 'no-pointer',
    })
    await publish(s.deps, s.a.artifact.revision)
    expect(await rollbackTheme(s.deps, { tenantId: T, actor: ros })).toMatchObject({
      code: 'no-previous',
    })
  })

  it('does not roll back to a revision that is itself broken', async () => {
    const { b, store, deps } = await published()
    const broken = new Proxy(store, {
      get: (t, k, r) => (k === 'getAsset' ? async () => null : Reflect.get(t, k, r)),
    }) as ThemeStore
    expect(
      await rollbackTheme({ ...deps, store: broken }, { tenantId: T, actor: ros }),
    ).toMatchObject({ code: 'asset-missing' })
    expect((await store.getPointer(T))?.revision).toBe(b.artifact.revision)
  })
})

// ---- the running app, stood in for by a function ------------------------------------------------------

interface Faults {
  wrongRevision?: boolean
  degraded?: boolean
  missingFile?: string
  badIntegrity?: boolean
  pageStatus?: number
  throwOn?: string
}

/** What the module serves for a tenant: the page, its stylesheet and its stored files. */
function fakeApp(store: ThemeStore, faults: () => Faults = () => ({})): Fetcher {
  return async (url, init) => {
    const f = faults()
    const u = new URL(url)
    if (f.throwOn && u.pathname.includes(f.throwOn)) throw new Error('connection refused')
    const pointer = await store.getPointer(T)
    const revision = f.wrongRevision ? 'ffffffffffffffff' : pointer!.revision
    const enc = (s: string) => new TextEncoder().encode(s)
    if (u.pathname === '/') {
      const art = (await store.getArtifact(T, pointer!.revision))!
      const css = enc(compileToCss(art))
      const integrity = f.badIntegrity
        ? 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
        : sha256Integrity(css)
      return {
        status: f.pageStatus ?? 200,
        headers: f.degraded ? { 'x-theme-source': 'last-known-good' } : {},
        body: enc(
          `<!DOCTYPE html><html class="light" data-theme-tenant="${T}" data-theme-revision="${revision}" data-host="${init?.headers?.host ?? ''}"><head><link rel="stylesheet" href="/_theme/${T}/${pointer!.revision}.css" integrity="${integrity}" crossorigin="anonymous"></head><body></body></html>`,
        ),
      }
    }
    const css = new RegExp(`^/_theme/${T}/([0-9a-f]{16})\\.css$`).exec(u.pathname)
    if (css) {
      const art = await store.getArtifact(T, css[1]!)
      return {
        status: art ? 200 : 404,
        headers: {},
        body: art ? enc(compileToCss(art)) : new Uint8Array(),
      }
    }
    const file = new RegExp(`^/_theme/${T}/([0-9a-f]{16})/(.+)$`).exec(u.pathname)
    if (file && file[2] !== f.missingFile) {
      const bytes = await store.getAsset(T, file[1]!, file[2]!)
      if (bytes) return { status: 200, headers: {}, body: bytes }
    }
    return { status: 404, headers: {}, body: new Uint8Array() }
  }
}

const health = (store: ThemeStore, art: ThemeArtifact, faults?: () => Faults) =>
  checkHealth({
    artifact: art,
    fetcher: fakeApp(store, faults),
    url: 'http://app.test',
    host: 'northstar.localhost',
  })

describe('the health check', () => {
  it('passes for a healthy app, with six checks', async () => {
    const { a, store } = await setup()
    await store.setPointer(T, a.artifact.revision, null)
    const r = await health(store, a.artifact)
    expect(r.ok).toBe(true)
    expect(r.checks.map((c) => c.name)).toEqual([
      'page',
      'revision',
      'not-degraded',
      'stylesheet',
      'files',
      'contrast',
    ])
  })

  it('sends the host name it was given', async () => {
    const { a, store } = await setup()
    await store.setPointer(T, a.artifact.revision, null)
    let seen = ''
    const spy: Fetcher = async (url, init) => {
      const r = await fakeApp(store)(url, init)
      if (new URL(url).pathname === '/') seen = new TextDecoder().decode(r.body)
      return r
    }
    await checkHealth({
      artifact: a.artifact,
      fetcher: spy,
      url: 'http://app.test',
      host: 'northstar.localhost',
    })
    expect(seen).toContain('data-host="northstar.localhost"')
  })

  it.each<[string, Faults, string]>([
    ['the page renders another revision', { wrongRevision: true }, 'revision'],
    ['the app served a fallback', { degraded: true }, 'not-degraded'],
    ['a stored file is not served (404)', { missingFile: '__first__' }, 'files'],
    ['the stylesheet does not match its integrity value', { badIntegrity: true }, 'stylesheet'],
    ['the page answers 500', { pageStatus: 500 }, 'page'],
  ])('fails when %s', async (_n, faults, check) => {
    const { a, store } = await setup()
    await store.setPointer(T, a.artifact.revision, null)
    const f = { ...faults, ...(faults.missingFile && { missingFile: a.artifact.assets[0]!.path }) }
    const r = await health(store, a.artifact, () => f)
    expect(r.ok).toBe(false)
    expect(r.checks.find((c) => c.name === check)?.ok).toBe(false)
  })

  it('fails, with the reason, when the app cannot be reached', async () => {
    const { a, store } = await setup()
    await store.setPointer(T, a.artifact.revision, null)
    const r = await health(store, a.artifact, () => ({ throwOn: '/' }))
    expect(r.ok).toBe(false)
    expect(r.checks[0]).toMatchObject({
      name: 'page',
      ok: false,
      detail: expect.stringContaining('connection refused'),
    })
  })
})

describe('publishing and checking in one step', () => {
  const run = (
    s: Awaited<ReturnType<typeof setup>>,
    revision: string,
    faults?: () => Faults,
    extra: Record<string, unknown> = {},
  ) =>
    publishAndVerify(s.deps, {
      tenantId: T,
      revision,
      actor: pat,
      approvedBy: 'bea',
      health: {
        fetcher: fakeApp(s.store, faults),
        url: 'http://app.test',
        host: 'northstar.localhost',
      },
      ...extra,
    })

  it('keeps a healthy publish', async () => {
    const s = await setup()
    const r = await run(s, s.a.artifact.revision)
    expect(r.ok).toBe(true)
    expect((await s.store.readAudit(T)).map((e) => [e.action, e.result])).toEqual([
      ['publish', 'ok'],
      ['check', 'ok'],
    ])
  })

  it('rolls back by itself when the new revision fails the check (a font that does not load)', async () => {
    const s = await setup()
    await publish(s.deps, s.a.artifact.revision)
    const font = s.b.artifact.assets.find((x) => x.kind === 'font') ?? s.b.artifact.assets[0]!
    const r = await run(s, s.b.artifact.revision, () => ({ missingFile: font.path }))
    expect(r).toMatchObject({
      ok: false,
      stage: 'health',
      rolledBack: { ok: true, to: s.a.artifact.revision },
    })
    expect((await s.store.getPointer(T))?.revision).toBe(s.a.artifact.revision)
    expect((await s.store.readAudit(T)).map((e) => [e.action, e.result])).toEqual([
      ['publish', 'ok'],
      ['publish', 'ok'],
      ['check', 'failed'],
      ['rollback', 'ok'],
    ])
    expect(s.events.map((e) => e.name)).toEqual([
      'theme.published',
      'theme.published',
      'theme.rollback',
    ])
  })

  it('tries again before it gives up, so a cached pointer has time to expire', async () => {
    const s = await setup()
    let calls = 0
    const waits: number[] = []
    const r = await run(s, s.a.artifact.revision, () => ({ wrongRevision: ++calls <= 6 }), {
      attempts: 3,
      wait: async () => void waits.push(calls),
    })
    // Each check makes several requests; the revision fault is on for the first attempt only.
    expect(r.ok).toBe(true)
    expect(waits.length).toBeGreaterThan(0)
  })

  it('ends a canary that fails the check, and leaves the pointer', async () => {
    const s = await setup()
    await publish(s.deps, s.a.artifact.revision)
    const r = await run(s, s.b.artifact.revision, () => ({ degraded: true }), { canaryPercent: 10 })
    expect(r).toMatchObject({ ok: false, stage: 'health' })
    const p = await s.store.getPointer(T)
    expect(p?.revision).toBe(s.a.artifact.revision)
    expect(p?.canary).toBeUndefined()
  })

  it('stops at the publish when the publish is refused', async () => {
    const s = await setup()
    const r = await run(s, 'ffffffffffffffff')
    expect(r).toMatchObject({ ok: false, stage: 'publish', failure: { code: 'artifact-missing' } })
  })
})

describe('requestFailure', () => {
  it('names a refused connection, even when the error has no message', () => {
    expect(requestFailure(Object.assign(new Error(''), { code: 'ECONNREFUSED' }))).toContain(
      'nothing is listening',
    )
    expect(requestFailure({ errors: [{ code: 'ECONNREFUSED' }], message: '' })).toContain(
      'could not connect',
    )
  })

  it('names an unknown host and a timeout', () => {
    expect(requestFailure({ code: 'ENOTFOUND' })).toContain('host name was not found')
    expect(requestFailure({ code: 'ETIMEDOUT' })).toContain('timed out')
  })

  it('keeps the message when there is one, and says so when there is nothing', () => {
    expect(requestFailure(new Error('The reply was too large'))).toBe('The reply was too large')
    expect(requestFailure({})).toBe('no reason was given')
    expect(requestFailure({ code: 'EWEIRD' })).toBe('failed (EWEIRD)')
  })
})

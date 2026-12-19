import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FileThemeStore } from '@brewflocktechnologies-ui/theme-engine/node'
import type { ThemeArtifact, ThemeEvent } from '@brewflocktechnologies-ui/theme-engine'
import { emitResolveEvents } from '../src/core/events'
import { resolveTheme } from '../src/core/resolve'
import { themeSourceFromStore } from '../src/hooks'
import type { ThemeHooks, ThemeSource } from '../src/types'
import { build } from './support'

const T = 'northstar'
const folders: string[] = []
afterEach(() => {
  for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true })
})

/** A store folder with two revisions of one tenant: the pointer is on `current`, and `previous` is the fallback. */
async function world() {
  const root = mkdtempSync(join(tmpdir(), 'theme-faults-'))
  folders.push(root)
  const store = new FileThemeStore(root)
  const previous = build('northstar', 'compact') as ThemeArtifact
  const current = build('northstar') as ThemeArtifact
  expect(previous.revision).not.toBe(current.revision)
  await store.putArtifact(T, previous, [])
  await store.putArtifact(T, current, [])
  await store.setPointer(T, previous.revision, null)
  await store.setPointer(T, current.revision, previous.revision)
  const events: ThemeEvent[] = []
  const degraded: string[] = []
  const hooks = (source: ThemeSource): ThemeHooks => ({
    resolveTenant: () => T,
    themeSource: source,
    onDegraded: (d) => degraded.push(d.servedWith),
    onThemeEvent: (e) => events.push(e),
  })
  const serve = async (source: ThemeSource = themeSourceFromStore(store), timeoutMs?: number) => {
    const h = hooks(source)
    const theme = await resolveTheme(h, {}, 'light', timeoutMs ? { timeoutMs } : {})
    emitResolveEvents(h, { eventSalt: 's', kitVersion: '0.3.0' }, theme, 1)
    return theme
  }
  const file = (...p: string[]) => join(root, T, ...p)
  return { root, store, previous, current, events, degraded, serve, file }
}

const names = (events: ThemeEvent[]) => events.map((e) => e.name)

describe('a healthy store', () => {
  it('serves the current revision and sends no fallback event', async () => {
    const w = await world()
    const r = await w.serve()
    expect(r).toMatchObject({ origin: 'current', artifact: { revision: w.current.revision } })
    expect(names(w.events)).toEqual(['theme.resolved', 'theme.resolve_duration_ms'])
    expect(w.degraded).toEqual([])
  })
})

describe('faults in the store end in the fallback and an event, never an exception', () => {
  const fallsBack = (
    w: Awaited<ReturnType<typeof world>>,
    r: Awaited<ReturnType<typeof resolveTheme>>,
    code: string,
  ) => {
    expect(r).toMatchObject({
      origin: 'last-known-good',
      degradedCode: code,
      artifact: { revision: w.previous.revision },
    })
    expect(names(w.events)).toContain('theme.degraded')
    expect(w.degraded).toEqual(['last-known-good'])
  }

  it('an artefact file that cannot be read (cut short)', async () => {
    const w = await world()
    writeFileSync(w.file('revisions', `${w.current.revision}.json`), '{"schema":"theme-art')
    fallsBack(w, await w.serve(), 'store-failed')
    expect(names(w.events)).toContain('theme.error')
  })

  it('an artefact whose content no longer matches its revision (hash mismatch)', async () => {
    const w = await world()
    const changed = {
      ...w.current,
      density: w.current.density === 'compact' ? 'comfortable' : 'compact',
    }
    writeFileSync(w.file('revisions', `${w.current.revision}.json`), JSON.stringify(changed))
    fallsBack(w, await w.serve(), 'invalid')
    expect(names(w.events)).toContain('theme.error')
  })

  it('an artefact file that is gone', async () => {
    const w = await world()
    unlinkSync(w.file('revisions', `${w.current.revision}.json`))
    fallsBack(w, await w.serve(), 'not-found')
  })

  it('a pointer to a revision that was never stored', async () => {
    const w = await world()
    writeFileSync(
      w.file('pointer.json'),
      JSON.stringify({ revision: 'ffffffffffffffff', previous: [w.previous.revision] }),
    )
    fallsBack(w, await w.serve(), 'not-found')
  })

  it('a pointer file that is not JSON', async () => {
    const w = await world()
    writeFileSync(w.file('pointer.json'), '{"revision":')
    const r = await w.serve()
    // With no readable pointer there is no last known good either, so the baseline is served.
    expect(r).toMatchObject({ origin: 'baseline', artifact: null, degradedCode: 'store-failed' })
    expect(names(w.events)).toEqual(expect.arrayContaining(['theme.degraded', 'theme.error']))
    expect(w.degraded).toEqual(['baseline'])
  })

  it('a slow read: the request does not wait for it', async () => {
    const w = await world()
    const base = themeSourceFromStore(w.store)
    const slow: ThemeSource = {
      ...base,
      getArtifact: async (t, rev) => {
        if (rev === w.current.revision) await new Promise((r) => setTimeout(r, 400))
        return base.getArtifact(t, rev)
      },
    }
    const started = performance.now()
    const r = await w.serve(slow, 50)
    expect(performance.now() - started).toBeLessThan(300)
    fallsBack(w, r, 'store-failed')
    expect(names(w.events)).toContain('theme.error')
  })

  it('a store that hangs on every read: the baseline, within the timeout', async () => {
    const w = await world()
    const hang = new Promise<never>(() => undefined)
    const stuck: ThemeSource = {
      getPointer: () => hang,
      getArtifact: () => hang,
      getLastKnownGood: () => hang,
    }
    const started = performance.now()
    const r = await w.serve(stuck, 40)
    expect(performance.now() - started).toBeLessThan(400)
    expect(r).toMatchObject({ origin: 'baseline', degradedCode: 'store-failed' })
  })

  it('both revisions broken: the baseline, with an event', async () => {
    const w = await world()
    unlinkSync(w.file('revisions', `${w.current.revision}.json`))
    unlinkSync(w.file('revisions', `${w.previous.revision}.json`))
    const r = await w.serve()
    expect(r).toMatchObject({ origin: 'baseline', artifact: null })
    expect(names(w.events)).toContain('theme.degraded')
    expect(w.degraded).toEqual(['baseline'])
  })

  it('a stored file that is missing does not stop the page: the artefact still serves', async () => {
    const w = await world()
    const r = await w.serve()
    expect(r.origin).toBe('current')
    expect(await w.store.getAsset(T, w.current.revision, '0000000000000000.woff2')).toBeNull()
  })
})

describe('themeSourceFromStore', () => {
  it('gives the pointer, and the newest earlier revision as the last known good', async () => {
    const w = await world()
    const s = themeSourceFromStore(w.store)
    expect(await s.getPointer(T)).toEqual({ revision: w.current.revision })
    expect(await s.getLastKnownGood!(T)).toEqual({ revision: w.previous.revision })
    expect(await s.getArtifact(T, w.current.revision)).toMatchObject({
      revision: w.current.revision,
    })
  })

  it('gives null for a tenant with nothing stored, and for a first revision with no earlier one', async () => {
    const w = await world()
    const s = themeSourceFromStore(w.store)
    expect(await s.getPointer('trailhead')).toBeNull()
    expect(await s.getLastKnownGood!('trailhead')).toBeNull()
    await w.store.putArtifact('trailhead', build('trailhead'), [])
    await w.store.setPointer('trailhead', build('trailhead').revision, null)
    expect(await s.getLastKnownGood!('trailhead')).toBeNull()
  })
})

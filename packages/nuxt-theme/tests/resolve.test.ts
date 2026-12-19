import { describe, expect, it, vi } from 'vitest'
import { assetVersion, resolveTheme, themeKeyFor } from '../src/core/resolve'
import { build, hooksFor, memorySource } from './support'

const current = build('northstar')
const previous = build('northstar', 'compact')
const other = build('trailhead')

const store = () => ({
  northstar: { [current.revision]: current, [previous.revision]: previous },
  trailhead: { [other.revision]: other },
})

describe('the tenant', () => {
  it('is the baseline when the app has no tenant for the request', async () => {
    const r = await resolveTheme(hooksFor(null, memorySource({}, {})), {}, 'light')
    expect(r).toMatchObject({ tenantId: null, origin: 'baseline', artifact: null })
    expect(r.degradedReason).toBeUndefined()
  })

  it.each(['', 'A', 'UPPER', '-lead', 'trail-', 'a'.repeat(41), '../etc', 'a b', 'x/y'])(
    'refuses the tenant id %j',
    async (id) => {
      const source = memorySource(store(), { northstar: current.revision })
      const r = await resolveTheme(hooksFor(id, source), {}, 'light')
      expect(r.origin).toBe('baseline')
      expect(r.tenantId).toBeNull()
      expect(source.calls).toEqual([])
    },
  )

  it('is the baseline when resolving throws, and does not touch the store', async () => {
    const source = memorySource(store(), { northstar: current.revision })
    const r = await resolveTheme(
      hooksFor(() => {
        throw new Error('directory down')
      }, source),
      {},
      'light',
    )
    expect(r.origin).toBe('baseline')
    expect(source.calls).toEqual([])
  })

  it('accepts an async hook', async () => {
    const source = memorySource(store(), { northstar: current.revision })
    const r = await resolveTheme(
      hooksFor(async () => 'northstar', source),
      {},
      'light',
    )
    expect(r.origin).toBe('current')
  })
})

describe('the fallback chain', () => {
  it('serves the current revision when it verifies', async () => {
    const source = memorySource(
      store(),
      { northstar: current.revision },
      { northstar: previous.revision },
    )
    const onDegraded = vi.fn()
    const r = await resolveTheme(hooksFor('northstar', source, onDegraded), {}, 'dark')
    expect(r).toMatchObject({
      tenantId: 'northstar',
      origin: 'current',
      mode: 'dark',
      density: current.density,
    })
    expect(r.artifact).toBe(current)
    expect(r.themeKey).toBe(themeKeyFor(current, 'dark'))
    expect(onDegraded).not.toHaveBeenCalled()
  })

  it('uses the last known good when the artefact is missing, and says so', async () => {
    const s = store()
    delete (s.northstar as Record<string, unknown>)[current.revision]
    const onDegraded = vi.fn()
    const source = memorySource(
      s,
      { northstar: current.revision },
      { northstar: previous.revision },
    )
    const r = await resolveTheme(hooksFor('northstar', source, onDegraded), {}, 'light')
    expect(r.origin).toBe('last-known-good')
    expect(r.artifact).toBe(previous)
    expect(r.degradedReason).toContain('was not found')
    expect(r.degradedCode).toBe('not-found')
    expect(onDegraded).toHaveBeenCalledWith({
      tenantId: 'northstar',
      servedWith: 'last-known-good',
      reason: r.degradedReason,
      code: 'not-found',
    })
  })

  it('uses the last known good when the artefact does not verify', async () => {
    const tampered = {
      ...current,
      vars: { ...current.vars, shared: { ...current.vars.shared, '--ui-radius': '9px' } },
    }
    const source = memorySource(
      { northstar: { [current.revision]: tampered, [previous.revision]: previous } },
      { northstar: current.revision },
      { northstar: previous.revision },
    )
    const r = await resolveTheme(hooksFor('northstar', source), {}, 'light')
    expect(r.origin).toBe('last-known-good')
    expect(r.degradedCode).toBe('invalid')
  })

  it("does not serve another tenant's artefact", async () => {
    const source = memorySource(
      { northstar: { [other.revision]: other } },
      { northstar: other.revision },
    )
    const r = await resolveTheme(hooksFor('northstar', source), {}, 'light')
    expect(r.origin).toBe('baseline')
    expect(r.artifact).toBeNull()
    expect(r.degradedReason).toContain('current:')
  })

  it('is the baseline when there is no pointer and no last known good', async () => {
    const onDegraded = vi.fn()
    const r = await resolveTheme(
      hooksFor('northstar', memorySource(store(), {}), onDegraded),
      {},
      'light',
    )
    expect(r).toMatchObject({ origin: 'baseline', tenantId: 'northstar' })
    expect(r.degradedReason).toContain('no revision is set')
    expect(r.degradedCode).toBe('no-revision')
    expect(onDegraded).toHaveBeenCalledWith(
      expect.objectContaining({ servedWith: 'baseline', code: 'no-revision' }),
    )
  })

  it('is the baseline when both revisions fail, with both reasons', async () => {
    const onDegraded = vi.fn()
    const source = memorySource(
      {},
      { northstar: current.revision },
      { northstar: previous.revision },
    )
    const r = await resolveTheme(hooksFor('northstar', source, onDegraded), {}, 'light')
    expect(r.origin).toBe('baseline')
    expect(r.degradedReason).toMatch(/current:.*; last known good:/)
    expect(onDegraded).toHaveBeenCalledOnce()
  })

  it('treats a store that throws as unavailable', async () => {
    const source = {
      getPointer: async () => {
        throw new Error('connection reset')
      },
      getArtifact: async () => null,
    }
    const r = await resolveTheme(hooksFor('northstar', source), {}, 'light')
    expect(r.origin).toBe('baseline')
    expect(r.degradedReason).toContain('the store failed (connection reset)')
    expect(r.degradedCode).toBe('store-failed')
  })

  it('treats a pointer that is not a revision as missing', async () => {
    const source = {
      getPointer: async () => ({ revision: 7 }) as unknown as { revision: string },
      getArtifact: async () => null,
    }
    const r = await resolveTheme(hooksFor('northstar', source), {}, 'light')
    expect(r.degradedReason).toContain('no revision is set')
  })
})

describe('keys', () => {
  it('has a key for the baseline', () => {
    expect(themeKeyFor(null, 'light')).toContain('baseline')
  })
  it('changes the key with the mode, the tenant, and the stored files', () => {
    expect(themeKeyFor(current, 'light')).not.toBe(themeKeyFor(current, 'dark'))
    expect(themeKeyFor(current, 'light')).not.toBe(themeKeyFor(other, 'light'))
    const moved = { ...current, assets: current.assets.map((a) => ({ ...a, hash: 'sha256-x' })) }
    expect(assetVersion(moved)).not.toBe(assetVersion(current))
  })
  it('says none when there are no stored files', () => {
    expect(assetVersion(null)).toBe('none')
    expect(assetVersion({ ...current, assets: [] })).toBe('none')
  })
})

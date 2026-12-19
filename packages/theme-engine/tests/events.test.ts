import { describe, expect, it } from 'vitest'
import {
  hashTenant,
  makeThemeEvent,
  privacyProblem,
  THEME_EVENT_NAMES,
  THEME_REASON_CODES,
  type ThemeEventFields,
} from '../src/index'

const base: ThemeEventFields = { tenantId: 'northstar', salt: 'pepper' }

describe('hashTenant', () => {
  it('is stable for one salt, differs for another, and does not show the tenant', () => {
    expect(hashTenant('northstar', 'a')).toBe(hashTenant('northstar', 'a'))
    expect(hashTenant('northstar', 'a')).not.toBe(hashTenant('northstar', 'b'))
    expect(hashTenant('northstar', 'a')).not.toBe(hashTenant('trailhead', 'a'))
    expect(hashTenant('northstar', 'a')).toMatch(/^[0-9a-f]{12}$/)
  })
})

describe('makeThemeEvent', () => {
  it('has every name the plan lists', () => {
    expect([...THEME_EVENT_NAMES]).toEqual([
      'theme.published',
      'theme.resolved',
      'theme.cache_hit',
      'theme.cache_miss',
      'theme.degraded',
      'theme.error',
      'theme.rollback',
      'theme.resolve_duration_ms',
    ])
  })

  it('builds an event with a hashed tenant and only the fields it was given', () => {
    const e = makeThemeEvent('theme.resolved', {
      ...base,
      revision: '677dcfd42a06d307',
      kitVersion: '0.3.0',
      outcome: 'current',
      durationMs: 12.6,
    })
    expect(e).toEqual({
      name: 'theme.resolved',
      tenant: hashTenant('northstar', 'pepper'),
      revision: '677dcfd42a06d307',
      kitVersion: '0.3.0',
      outcome: 'current',
      durationMs: 13,
    })
    expect(JSON.stringify(e)).not.toContain('northstar')
  })

  it('accepts the baseline revision and every reason code', () => {
    for (const reason of THEME_REASON_CODES)
      expect(
        makeThemeEvent('theme.degraded', { ...base, revision: 'baseline', reason }).reason,
      ).toBe(reason)
  })

  it.each([
    ['an unknown name', () => makeThemeEvent('theme.leaked' as never, base)],
    [
      'a revision that is not a hash',
      () => makeThemeEvent('theme.resolved', { ...base, revision: '#ff0000' }),
    ],
    [
      'a free-text revision',
      () => makeThemeEvent('theme.resolved', { ...base, revision: 'rev 1' }),
    ],
    [
      'a kit version with text in it',
      () => makeThemeEvent('theme.resolved', { ...base, kitVersion: 'a@b.com' }),
    ],
    [
      'a reason that is not a code',
      () => makeThemeEvent('theme.degraded', { ...base, reason: 'file /x?y=1 missing' as never }),
    ],
    ['a negative duration', () => makeThemeEvent('theme.resolved', { ...base, durationMs: -1 })],
    [
      'a duration that is not a number',
      () => makeThemeEvent('theme.resolved', { ...base, durationMs: NaN }),
    ],
  ])('refuses %s', (_, make) => {
    expect(make).toThrow()
  })
})

describe('privacyProblem', () => {
  it('passes a normal event', () => {
    expect(
      privacyProblem(makeThemeEvent('theme.resolved', { ...base, outcome: 'current' })),
    ).toBeUndefined()
  })

  it.each([
    ['a hex colour', { x: '#3b43b8' }],
    ['a hex colour', { x: 'colour #fff here' }],
    ['a colour function', { x: 'oklch(0.5 0.1 200)' }],
    ['a colour function', { x: 'rgb(1, 2, 3)' }],
    ['a URL with a query string', { x: 'https://example.com/a?token=1' }],
    ['a query string', { x: '/a?tenant=x' }],
    ['an email address', { x: 'ada@example.com' }],
  ])('finds %s', (what, value) => {
    expect(privacyProblem(value)).toContain(what)
  })

  it('does not mistake a revision hash for a colour', () => {
    expect(privacyProblem({ revision: '00ff00ff00ff00ff' })).toBeUndefined()
  })
})

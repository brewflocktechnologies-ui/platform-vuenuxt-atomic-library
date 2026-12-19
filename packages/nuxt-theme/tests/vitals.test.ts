import { describe, expect, it } from 'vitest'
import { privacyProblem } from '@brewflocktechnologies-ui/theme-engine'
import { buildVitalPayload, deviceClass, routeFamily, VITAL_TARGETS } from '../src/core/vitals'

const ctx = {
  tenant: 'a1b2c3d4e5f6',
  revision: 'r7',
  route: '/inbox/:id',
  device: 'desktop',
} as const

describe('route family', () => {
  it('keeps the pattern the app wrote, never the address', () => {
    expect(routeFamily('/inbox/:id', '/inbox/12345')).toBe('/inbox/:id')
  })
  it('falls back to the first segment, with unusual characters removed', () => {
    expect(routeFamily(undefined, '/inbox/12345?q=secret')).toBe('/inbox')
    expect(routeFamily(undefined, '/a@b.com/x')).toBe('/abcom')
    expect(routeFamily(undefined, '/')).toBe('/')
    expect(routeFamily('not-a-path', '/')).toBe('/')
  })
  it('limits the length', () => {
    expect(routeFamily('/' + 'a'.repeat(200), '/').length).toBe(80)
  })
})

describe('device class', () => {
  it.each([
    [320, 'phone'],
    [639, 'phone'],
    [640, 'tablet'],
    [1023, 'tablet'],
    [1024, 'desktop'],
    [2560, 'desktop'],
  ] as const)('%i px is %s', (w, expected) => expect(deviceClass(w)).toBe(expected))
})

describe('vital payload', () => {
  it('rounds the value, keeps three decimals of CLS and carries only labels', () => {
    expect(buildVitalPayload({ name: 'LCP', value: 1234.56, rating: 'good' }, ctx)).toEqual({
      metric: 'LCP',
      value: 1235,
      rating: 'good',
      tenant: 'a1b2c3d4e5f6',
      revision: 'r7',
      route: '/inbox/:id',
      device: 'desktop',
    })
    expect(buildVitalPayload({ name: 'CLS', value: 0.123456, rating: 'poor' }, ctx)?.value).toBe(
      0.123,
    )
  })
  it('adds the kit version when it is known', () => {
    expect(
      buildVitalPayload({ name: 'INP', value: 90, rating: 'good' }, { ...ctx, kitVersion: '0.3.0' })
        ?.kitVersion,
    ).toBe('0.3.0')
  })
  it('ignores metrics it does not report, and values that are not numbers', () => {
    expect(buildVitalPayload({ name: 'FCP', value: 1, rating: 'good' }, ctx)).toBeUndefined()
    expect(
      buildVitalPayload({ name: 'LCP', value: Number.NaN, rating: 'good' }, ctx),
    ).toBeUndefined()
    expect(buildVitalPayload({ name: 'LCP', value: -1, rating: 'good' }, ctx)).toBeUndefined()
  })
  it('treats an unknown rating as poor', () => {
    expect(buildVitalPayload({ name: 'LCP', value: 1, rating: 'odd' }, ctx)?.rating).toBe('poor')
  })
  it('passes the same privacy check as the theme events', () => {
    const p = buildVitalPayload({ name: 'LCP', value: 1, rating: 'good' }, ctx)
    expect(privacyProblem(p)).toBeUndefined()
  })
})

describe('targets', () => {
  it('are the ones the product agreed: LCP 2.5 s, INP 200 ms, CLS 0.1', () => {
    expect(VITAL_TARGETS).toEqual({ LCP: 2500, INP: 200, CLS: 0.1 })
  })
})

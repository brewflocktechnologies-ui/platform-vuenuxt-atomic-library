import { describe, expect, it } from 'vitest'
import {
  allowedPrimaryPalettes,
  basePrimaryPalette,
  resolveTenantTheme,
  sampleSeeds,
  validateTenantSeed,
} from '../src/theme/index.ts'

// These run in Node with no DOM: the backend uses the same functions to validate a saved tenant theme.
describe('validateTenantSeed', () => {
  it('accepts the default and allowed palettes', () => {
    expect(validateTenantSeed({ primary: 'green' })).toEqual({
      ok: true,
      seed: { primary: 'green' },
    })
    expect(validateTenantSeed({ primary: 'indigo' }).ok).toBe(true)
    expect(validateTenantSeed({ primary: 'slate' }).ok).toBe(true)
  })

  it('allows blue, which sits on the info hue', () => {
    expect(validateTenantSeed({ primary: 'blue' }).ok).toBe(true)
  })

  it('rejects palettes that clash with a meaning colour', () => {
    for (const primary of ['red', 'rose']) {
      const r = validateTenantSeed({ primary })
      expect(r.ok).toBe(false)
      expect(!r.ok && r.reason).toContain('hue is within')
    }
  })

  it('rejects palettes that are harder to read than the default', () => {
    for (const primary of ['yellow', 'amber', 'lime']) {
      const r = validateTenantSeed({ primary })
      expect(r.ok).toBe(false)
      expect(!r.ok && r.reason).toContain('below the default')
    }
  })

  it('rejects anything that is not a palette name', () => {
    expect(validateTenantSeed(null).ok).toBe(false)
    expect(validateTenantSeed('indigo').ok).toBe(false)
    expect(validateTenantSeed({}).ok).toBe(false)
    expect(validateTenantSeed({ primary: 42 }).ok).toBe(false)
    expect(validateTenantSeed({ primary: '#ff0000' }).ok).toBe(false)
    expect(validateTenantSeed({ primary: 'nope' }).ok).toBe(false)
  })
})

describe('resolveTenantTheme', () => {
  it('writes the 11 primary shades as literal OKLCH, not as var() references', () => {
    const { cssVars } = resolveTenantTheme({ primary: 'indigo' })
    expect(Object.keys(cssVars)).toEqual(
      [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((s) => `--ui-color-primary-${s}`),
    )
    for (const v of Object.values(cssVars)) expect(v).toMatch(/^oklch\(/)
  })

  it('throws for a palette that is not allowed', () => {
    expect(() => resolveTenantTheme({ primary: 'yellow' })).toThrow()
  })
})

describe('sample seeds', () => {
  it('start with the default and are all allowed', () => {
    expect(sampleSeeds[0]).toBe(basePrimaryPalette)
    expect(sampleSeeds).toHaveLength(11)
    for (const s of sampleSeeds) expect(allowedPrimaryPalettes).toContain(s)
  })
})

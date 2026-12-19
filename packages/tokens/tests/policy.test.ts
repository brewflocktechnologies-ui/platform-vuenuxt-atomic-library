import { describe, expect, it } from 'vitest'
import {
  closeMeaningColors,
  floor2,
  GREY_CHROMA,
  hueAndChroma,
  hueDistance,
  HUE_GUARD_DEGREES,
  isPrimaryPair,
  PRIMARY_SHADE,
  TENANT_FOCUS_MIN,
} from '../src/contrast/index.ts'
import { collectRefs, refPath } from '../src/dtcg/index.ts'

describe('contrast policy (shared with the theme engine)', () => {
  it('measures the shortest way round the colour wheel', () => {
    expect(hueDistance(10, 350)).toBe(20)
    expect(hueDistance(350, 10)).toBe(20)
    expect(hueDistance(90, 90)).toBe(0)
    expect(hueDistance(0, 180)).toBe(180)
  })

  it('rounds a floor down so it never asks for more than the default reaches', () => {
    expect(floor2(3.999)).toBe(3.99)
    expect(floor2(4.5)).toBe(4.5)
  })

  it('finds the meaning colours a hue is too close to, and ignores greys', () => {
    const meaning = [
      { name: 'error', h: 25 },
      { name: 'warning', h: 86 },
    ]
    expect(closeMeaningColors({ h: 30, c: 0.2 }, meaning)).toEqual(['error'])
    expect(closeMeaningColors({ h: 25 + HUE_GUARD_DEGREES, c: 0.2 }, meaning)).toEqual([])
    expect(closeMeaningColors({ h: 25, c: GREY_CHROMA - 0.01 }, meaning)).toEqual([])
  })

  it('lets a blue brand sit on the info hue, and still guards the others', () => {
    const meaning = [
      { name: 'info', h: 260 },
      { name: 'error', h: 25 },
    ]
    expect(closeMeaningColors({ h: 262, c: 0.2 }, meaning)).toEqual([])
    expect(closeMeaningColors({ h: 266, c: 0.18 }, meaning)).toEqual([])
    expect(closeMeaningColors({ h: 20, c: 0.2 }, meaning)).toEqual(['error'])
  })

  it('reads hue and chroma, and refuses what is not a colour', () => {
    const { h, c } = hueAndChroma('oklch(0.6 0.2 140)')
    expect(Math.round(h)).toBe(140)
    expect(c).toBeCloseTo(0.2, 2)
    expect(hueAndChroma('#808080').c).toBeLessThan(0.001)
    expect(() => hueAndChroma('nope')).toThrow(/Cannot read/)
  })

  it('knows which pairs depend on the primary colour and which shade Nuxt UI reads', () => {
    expect(isPrimaryPair('feedback.primary.solid')).toBe(true)
    expect(isPrimaryPair('feedback.error.solid')).toBe(false)
    expect(PRIMARY_SHADE).toEqual({ light: 500, dark: 400 })
    expect(TENANT_FOCUS_MIN).toBe(1.4)
  })
})

describe('references', () => {
  it('reads the path of a reference and every reference inside a value', () => {
    expect(refPath('{a.b}')).toBe('a.b')
    expect(refPath('a.b')).toBeUndefined()
    expect(refPath(3)).toBeUndefined()
    expect(collectRefs({ x: '{a}', y: ['{b}', 4], z: { w: '{c}' } })).toEqual(
      ['{a}', '{b}', '{c}'].map((r) => r.slice(1, -1)),
    )
  })
})

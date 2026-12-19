import { formatHex } from 'culori'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { palettes } from '@brewflocktechnologies-ui/ui-tokens'
import { computeCurves } from '../src/curves'
import curves from '../src/curves.json'
import {
  checkScale,
  colorDifference,
  derivePalette,
  readColor,
  SHADES,
  toHex,
  type Scale,
} from '../src/palette'

const hex = fc
  .tuple(
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
  )
  .map(([r, g, b]) => formatHex({ mode: 'rgb', r: r / 255, g: g / 255, b: b / 255 }))

describe('curves', () => {
  it('are the mean of the Tailwind palettes (so the file is not stale)', () => {
    expect(computeCurves(palettes as never, curves.shades)).toEqual(curves)
    expect(curves.palettes).toBe(26)
  })

  it('go from light to dark', () => {
    for (let i = 1; i < curves.l.length; i++)
      expect(curves.l[i]).toBeLessThan(curves.l[i - 1] as number)
  })
})

describe('derivePalette', () => {
  it('always gives eleven shades from light to dark', () => {
    fc.assert(
      fc.property(hex, (color) => {
        const { scale } = derivePalette(color)
        const lightness = SHADES.map((s) => (readColor(scale[s]) as { l: number }).l)
        for (let i = 1; i < lightness.length; i++)
          expect(lightness[i]).toBeLessThan(lightness[i - 1] as number)
        expect(checkScale(scale).notMonotonic).toEqual([])
      }),
      { numRuns: 300 },
    )
  })

  it('keeps every shade inside sRGB', () => {
    fc.assert(
      fc.property(hex, (color) => {
        expect(checkScale(derivePalette(color).scale).outsideSrgb).toEqual([])
      }),
      { numRuns: 300 },
    )
  })

  it.each(['#0c00ea', '#0100dc', '#009e9f', '#af00f6', '#32fc00', '#dc00b2'])(
    'keeps a brand colour on the edge of sRGB inside it after rounding: %s',
    (color) => {
      expect(checkScale(derivePalette(color).scale).outsideSrgb).toEqual([])
    },
  )

  it('pins the brand colour exactly (within half a ΔE)', () => {
    fc.assert(
      fc.property(hex, (color) => {
        const { scale, pinned } = derivePalette(color)
        expect(colorDifference(scale[pinned], color)).toBeLessThanOrEqual(0.5)
      }),
      { numRuns: 300 },
    )
  })

  it('gives the same bytes for the same input', () => {
    fc.assert(
      fc.property(hex, (color) => {
        expect(JSON.stringify(derivePalette(color))).toBe(JSON.stringify(derivePalette(color)))
      }),
      { numRuns: 50 },
    )
  })

  it('keeps the hue and handles greys, black and white', () => {
    const { scale } = derivePalette('#3b43b8')
    const hues = SHADES.map((s) => (readColor(scale[s]) as { h: number }).h)
    expect(new Set(hues.map((h) => Math.round(h))).size).toBe(1)
    for (const grey of ['#808080', '#000000', '#ffffff']) {
      const d = derivePalette(grey)
      expect(SHADES.every((s) => (readColor(d.scale[s]) as { c: number }).c < 0.001)).toBe(true)
    }
  })

  it('refuses something that is not a colour', () => {
    expect(() => derivePalette('not a colour')).toThrow(/Cannot read/)
    expect(() => toHex('nope')).toThrow(/Cannot read/)
    expect(readColor('nope')).toBeUndefined()
  })
})

describe('checkScale', () => {
  const good = derivePalette('#3b43b8').scale

  it('accepts a derived scale', () => {
    expect(checkScale(good)).toEqual({ notMonotonic: [], outsideSrgb: [], outsideDisplay: [] })
  })

  it('finds a shade that is not darker than the one before', () => {
    const bad: Scale = { ...good, 600: good[500] }
    expect(checkScale(bad).notMonotonic).toContain(600)
  })

  it('finds colours outside sRGB and outside Display P3', () => {
    const wide: Scale = { ...good, 500: 'oklch(0.64 0.3 150)', 600: 'oklch(0.55 0.5 150)' }
    const result = checkScale(wide)
    expect(result.outsideSrgb).toContain(500)
    expect(result.outsideDisplay).toContain(600)
  })
})

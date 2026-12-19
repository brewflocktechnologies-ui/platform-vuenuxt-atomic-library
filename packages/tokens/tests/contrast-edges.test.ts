import { describe, expect, it } from 'vitest'
import {
  blend,
  closeMeaningColors,
  floor2,
  hueAndChroma,
  hueDistance,
  ratio,
} from '../src/contrast'

describe('contrast edges', () => {
  it('refuses to blend a colour it cannot read', () => {
    expect(() => blend('not a colour', 0.5, '#ffffff')).toThrow('Cannot blend')
    expect(() => blend('#000000', 0.5, 'also not')).toThrow('Cannot blend')
  })

  it('blends at the given alpha, as a browser does', () => {
    expect(blend('#000000', 0.5, '#ffffff')).toBe('#808080')
    expect(blend('#ff0000', 1, '#ffffff')).toBe('#ff0000')
    expect(blend('#ff0000', 0, '#ffffff')).toBe('#ffffff')
  })

  it('gives the WCAG ratio', () => {
    expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(ratio('#777777', '#777777')).toBe(1)
  })

  it('reads hue and chroma, and gives a grey colour no hue and no chroma', () => {
    expect(hueAndChroma('#808080')).toMatchObject({ c: expect.closeTo(0, 3) })
    const blue = hueAndChroma('#0000ff')
    expect(blue.c).toBeGreaterThan(0.2)
    expect(blue.h).toBeGreaterThan(250)
    expect(() => hueAndChroma('nope')).toThrow('Cannot read the colour')
  })

  it('measures the smallest angle between two hues, both ways round', () => {
    expect(hueDistance(10, 350)).toBe(20)
    expect(hueDistance(350, 10)).toBe(20)
    expect(hueDistance(0, 180)).toBe(180)
    expect(hueDistance(90, 90)).toBe(0)
  })

  it('rounds a floor down to two decimals', () => {
    expect(floor2(4.569)).toBe(4.56)
    expect(floor2(3)).toBe(3)
  })

  it('names the meaning colours a hue is too close to, and none for grey', () => {
    const meaning = [
      { name: 'error', h: 25 },
      { name: 'success', h: 150 },
    ]
    expect(closeMeaningColors({ h: 28, c: 0.15 }, meaning)).toEqual(['error'])
    expect(closeMeaningColors({ h: 28, c: 0 }, meaning)).toEqual([])
    expect(closeMeaningColors({ h: 270, c: 0.15 }, meaning)).toEqual([])
  })
})

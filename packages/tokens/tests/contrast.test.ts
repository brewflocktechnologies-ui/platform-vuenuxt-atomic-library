import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { blend, ratio, themePairs } from '../src/contrast/index.ts'
import { makeColorOf } from '../build/theme.ts'
import { Resolver } from '../build/model.ts'
import { realTokens, srcDir } from './helpers.ts'

describe('contrast maths', () => {
  it('matches known WCAG ratios', () => {
    expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(ratio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(ratio('#777777', '#ffffff')).toBeCloseTo(4.48, 1)
  })

  it('composites a translucent colour over its background', () => {
    expect(blend('#000000', 0.5, '#ffffff')).toBe('#808080')
    expect(blend('#ff0000', 1, '#ffffff')).toBe('#ff0000')
    expect(blend('#ff0000', 0, '#ffffff')).toBe('#ffffff')
  })
})

describe("Nuxt UI's default theme", () => {
  const r = new Resolver(realTokens())
  const waivers = JSON.parse(readFileSync(`${srcDir}/a11y-waivers.json`, 'utf8')).waivers as Record<
    string,
    { floor: number }
  >

  it('has the body text pairs at AA', () => {
    const pairs = themePairs(makeColorOf(r, 'light'))
    for (const id of [
      'text.highlighted/bg.default',
      'text.default/bg.default',
      'text.muted/bg.default',
    ]) {
      expect(pairs.find((p) => p.id === id)!.ratio).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('documents that the default green does not reach AA in light mode', () => {
    const solid = themePairs(makeColorOf(r, 'light')).find(
      (p) => p.id === 'feedback.primary.solid',
    )!
    expect(solid.ratio).toBeLessThan(3)
    expect(waivers['feedback.primary.solid@light']).toBeDefined()
  })

  it('has a waiver for every failing pair and none for a passing pair', () => {
    const failing = new Set<string>()
    for (const mode of ['light', 'dark'] as const) {
      for (const p of themePairs(makeColorOf(r, mode)))
        if (p.ratio < p.needed) failing.add(`${p.id}@${mode}`)
    }
    expect([...failing].sort()).toEqual(Object.keys(waivers).sort())
  })

  it('recolours the pairs that depend on primary for a tenant', () => {
    const indigo = themePairs(makeColorOf(r, 'light', 'indigo')).find(
      (p) => p.id === 'feedback.primary.solid',
    )!
    const green = themePairs(makeColorOf(r, 'light')).find(
      (p) => p.id === 'feedback.primary.solid',
    )!
    expect(indigo.ratio).toBeGreaterThan(green.ratio)
    expect(
      themePairs(makeColorOf(r, 'light', 'indigo')).find((p) => p.id === 'text.default/bg.default')!
        .ratio,
    ).toBe(
      themePairs(makeColorOf(r, 'light')).find((p) => p.id === 'text.default/bg.default')!.ratio,
    )
  })
})

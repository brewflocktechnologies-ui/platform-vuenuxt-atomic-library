import { describe, expect, it } from 'vitest'
import {
  compile,
  contrastRows,
  overridesFromArtifact,
  recheckArtifact,
  type ThemeArtifact,
} from '../src/index'
import { nodeFontReader } from '../src/node'
import { goodTenants, loadFixture } from './helpers'

const artifact = (name: string): ThemeArtifact => {
  const r = compile(loadFixture(name), { fontReader: nodeFontReader })
  if (!r.ok) throw new Error(`${name} did not compile`)
  return r.artifact
}

describe('re-checking a stored artefact', () => {
  it.each(goodTenants)("%s passes today's rules", (name) => {
    expect(recheckArtifact(artifact(name))).toEqual([])
  })

  it('reads the primary colour and the role colours from the variables, in each mode', () => {
    const a = artifact('northstar')
    for (const mode of ['light', 'dark'] as const) {
      const o = overridesFromArtifact(a, mode)
      expect(o['color.feedback.primary']).toBeTruthy()
      expect(o['color.feedback.primary']).not.toMatch(/var\(/)
    }
  })

  it('finds a colour that no longer passes', () => {
    const a = artifact('northstar')
    const weak = JSON.parse(JSON.stringify(a)) as ThemeArtifact
    const key = /var\((--ui-color-primary-\d+)\)/.exec(weak.vars.light['--ui-primary']!)![1]!
    for (const group of [weak.vars.shared, weak.vars.light])
      if (key in group) group[key] = 'oklch(0.98 0.01 90)'
    const problems = recheckArtifact(weak)
    expect(problems.length).toBeGreaterThan(0)
    expect(problems.every((p) => p.code === 'contrast-too-low')).toBe(true)
    expect(problems[0]!.message).toMatch(/light mode/)
  })

  it('leaves out a scale whose shade it cannot tell', () => {
    const a = JSON.parse(JSON.stringify(artifact('baseline'))) as ThemeArtifact
    a.vars.light['--ui-neutral'] = 'var(--ui-color-neutral-500)'
    expect(overridesFromArtifact(a, 'light')['color.feedback.neutral']).toBeUndefined()
  })
})

describe('the contrast table of an artefact', () => {
  it('lists every checked pair in both modes, passing ones too, with the floor each must reach', () => {
    const rows = contrastRows(artifact('northstar'))
    expect(new Set(rows.map((r) => r.mode))).toEqual(new Set(['light', 'dark']))
    expect(rows.length).toBeGreaterThan(20)
    expect(rows.every((r) => r.pass)).toBe(true)
    for (const r of rows) {
      expect(r.use).toMatch(/^[A-Z]/)
      expect(r.ratio).toBeGreaterThanOrEqual(r.needed)
    }
  })

  it('marks a pair that falls short', () => {
    const a = artifact('northstar')
    const worse = JSON.parse(JSON.stringify(a)) as ThemeArtifact
    const shade = /(\d{2,3})\)$/.exec(worse.vars.light['--ui-primary']!)![1]
    worse.vars.light[`--ui-color-primary-${shade}`] = 'oklch(0.95 0.01 264)'
    const rows = contrastRows(worse)
    expect(rows.some((r) => !r.pass)).toBe(true)
    expect(rows.filter((r) => !r.pass).length).toBe(recheckArtifact(worse).length)
  })
})

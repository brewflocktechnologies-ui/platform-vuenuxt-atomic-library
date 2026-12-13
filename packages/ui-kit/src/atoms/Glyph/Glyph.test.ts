import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PGlyph } from './index'
import { GLYPHS, type GlyphName } from './glyphs'

const names = Object.keys(GLYPHS) as GlyphName[]

describe('PGlyph', () => {
  it('draws every glyph, hidden from screen readers', () => {
    for (const name of names) {
      const svg = mount(PGlyph, { props: { name } }).get('svg')
      expect(svg.attributes('aria-hidden')).toBe('true')
      expect(svg.findAll('path').length).toBeGreaterThan(0)
    }
  })

  it('takes a size', () => {
    const svg = mount(PGlyph, { props: { name: 'bell', size: 16 } }).get('svg')
    expect(svg.attributes('width')).toBe('16')
    expect(svg.attributes('height')).toBe('16')
  })
})

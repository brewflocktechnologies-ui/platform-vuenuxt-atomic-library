import { Parser } from 'htmlparser2'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { sanitizeSvg, SVG_ATTRIBUTES, SVG_ELEMENTS } from '../src/assets/svg'
import { GOOD_SVGS, HOSTILE_SVGS } from './corpus/svg'

/** Every element and attribute in a piece of SVG text. */
function inventory(svg: string) {
  const elements: string[] = []
  const attributes: string[] = []
  const values: string[] = []
  new Parser(
    {
      onopentag(name, attribs) {
        elements.push(name)
        for (const [k, v] of Object.entries(attribs)) {
          attributes.push(k)
          values.push(v)
        }
      },
    },
    { xmlMode: true },
  ).end(svg)
  return { elements, attributes, values }
}

describe('the hostile corpus', () => {
  it('has at least 30 files', () => {
    expect(HOSTILE_SVGS.length).toBeGreaterThanOrEqual(30)
  })

  for (const c of HOSTILE_SVGS) {
    it(`${c.name}: is ${c.outcome === 'refused' ? 'refused' : 'cleaned'}`, () => {
      const r = sanitizeSvg(c.svg, 'assets/logo.svg')
      if (c.outcome === 'refused') {
        expect(r.ok).toBe(false)
        expect(r.svg).toBe('')
        expect(r.problems.some((p) => p.code === 'svg-forbidden')).toBe(true)
        return
      }
      expect(r.ok).toBe(true)
      expect(r.problems.every((p) => p.code === 'svg-cleaned')).toBe(true)
      expect(r.removed.length).toBeGreaterThan(0)
      // Nothing dangerous is left, however it got through.
      expect(r.svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(
        /<script|<style|<use|<image|<a[ >]|<foreignObject|on\w+=|javascript:|https?:|@import|<!ENTITY|<!DOCTYPE/i,
      )
    })
  }

  it('leaves only allowed elements and attributes in anything it keeps', () => {
    for (const c of [...HOSTILE_SVGS, ...GOOD_SVGS]) {
      const r = sanitizeSvg(c.svg)
      if (!r.ok) continue
      const { elements, attributes } = inventory(r.svg)
      for (const e of elements) expect(SVG_ELEMENTS.has(e), `${c.name}: <${e}>`).toBe(true)
      for (const a of attributes)
        expect(SVG_ATTRIBUTES.has(a) || a === 'xmlns', `${c.name}: ${a}`).toBe(true)
    }
  })

  it('keeps that promise for random mixes of elements and attributes', () => {
    const elements = [
      'rect',
      'path',
      'g',
      'script',
      'style',
      'use',
      'a',
      'image',
      'text',
      'circle',
      'foreignObject',
      'animate',
      'linearGradient',
    ]
    const attributes = [
      'fill',
      'onload',
      'href',
      'style',
      'class',
      'd',
      'width',
      'xlink:href',
      'transform',
      'id',
      'stroke',
      'onclick',
    ]
    const values = [
      '#fff',
      'javascript:x',
      'url(#a)',
      'url(http://x)',
      '10',
      'a b',
      '#a',
      'data:x',
      '<x>',
    ]
    const element = fc.record({
      tag: fc.constantFrom(...elements),
      attrs: fc.array(fc.tuple(fc.constantFrom(...attributes), fc.constantFrom(...values)), {
        maxLength: 4,
      }),
    })
    fc.assert(
      fc.property(fc.array(element, { maxLength: 8 }), (list) => {
        const body = list
          .map((e) => `<${e.tag}${e.attrs.map(([k, v]) => ` ${k}="${v}"`).join('')}/>`)
          .join('')
        const r = sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`)
        if (!r.ok) return
        const inv = inventory(r.svg)
        for (const e of inv.elements) expect(SVG_ELEMENTS.has(e)).toBe(true)
        for (const a of inv.attributes) expect(SVG_ATTRIBUTES.has(a) || a === 'xmlns').toBe(true)
        for (const [k, v] of inv.attributes.map((a, i) => [a, inv.values[i]] as const))
          if (k !== 'xmlns') expect(v).not.toMatch(/javascript:|data:|<|https?:/i)
      }),
      { numRuns: 300 },
    )
  })
})

describe('good files', () => {
  for (const c of GOOD_SVGS) {
    it(`${c.name}: comes out the same each time and with nothing removed`, () => {
      const a = sanitizeSvg(c.svg)
      expect(a.ok).toBe(true)
      expect(a.removed).toEqual([])
      expect(a.problems).toEqual([])
      expect(sanitizeSvg(a.svg).svg).toBe(a.svg)
      expect(a.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    })
  }

  it('writes text with the right escapes and drops stray text', () => {
    const r = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg">stray<title>A &amp; B &lt;c&gt;</title></svg>',
    )
    expect(r.svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg"><title>A &amp; B &lt;c&gt;</title></svg>',
    )
  })

  it('keeps a reference between gradients, and drops an id that is not a name', () => {
    const r = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><linearGradient id="a" xlink:href="#b"/><linearGradient id="b"/><rect id="1 bad"/></svg>',
    )
    expect(r.svg).toContain('<linearGradient id="a" href="#b"/>')
    expect(r.svg).not.toContain('1 bad')
  })

  it('reports where the problem is', () => {
    expect(sanitizeSvg('<svg><script/></svg>', 'assets/logo.svg').problems[0]?.path).toBe(
      'assets/logo.svg',
    )
  })
})

import { describe, expect, it } from 'vitest'
import { buildOutputs } from '../build/emit.ts'
import { colorToCss, colorToHex, valueToCss } from '../src/dtcg/index.ts'
import { realTokens } from './helpers.ts'

const out = buildOutputs(realTokens())

describe('format', () => {
  it('formats OKLCH, translucent sRGB and hex', () => {
    expect(colorToCss({ colorSpace: 'oklch', components: [0.723, 0.219, 149.579], alpha: 1 })).toBe(
      'oklch(0.723 0.219 149.579)',
    )
    expect(colorToCss({ colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.1 })).toBe(
      'rgb(0 0 0 / 0.1)',
    )
    expect(colorToHex({ colorSpace: 'oklch', components: [1, 0, 0] })).toBe('#ffffff')
  })

  it('formats dimensions, durations, easing and font families', () => {
    expect(valueToCss('dimension', { value: 0.25, unit: 'rem' })).toBe('0.25rem')
    expect(valueToCss('duration', { value: 150, unit: 'ms' })).toBe('150ms')
    expect(valueToCss('cubicBezier', [0.4, 0, 0.2, 1])).toBe('cubic-bezier(0.4, 0, 0.2, 1)')
    expect(valueToCss('fontFamily', ['ui-sans-serif', 'Apple Color Emoji'])).toBe(
      'ui-sans-serif, "Apple Color Emoji"',
    )
  })
})

describe('tokens.css', () => {
  const css = out['tokens.css']

  it('aliases Nuxt UI variables and never overrides them', () => {
    expect(css).toContain('--p-color-bg-default: var(--ui-bg);')
    expect(css).toContain('--p-color-feedback-primary: var(--ui-primary);')
    expect(css).not.toMatch(/^\s*--ui-[a-z-]+:/m)
  })

  it('emits dark-only differences, density and reduced motion', () => {
    expect(css).toContain('.dark {')
    expect(css).toContain('--p-color-feedback-neutral: var(--ui-color-neutral-400);')
    expect(css).toContain('[data-density="compact"] {')
    expect(css).toContain('--p-conversation-row-height: var(--p-size-row-compact);')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    // A token with the same value in both modes is emitted only in :root.
    expect(css.match(/--p-color-bg-default:/g)).toHaveLength(1)
  })

  it('emits chat tokens as aliases of semantic colours', () => {
    expect(css).toContain('--p-owner-ai: var(--p-color-feedback-info);')
    expect(css).toContain('--p-owner-me: var(--p-color-feedback-success);')
    expect(css).toContain(
      '--p-author-note-bg: color-mix(in oklab, var(--p-color-feedback-warning) 10%, transparent);',
    )
    expect(css).toContain('--p-sla-breached: var(--p-color-feedback-error);')
  })

  it('never emits primitives', () => {
    expect(css).not.toContain('--p-color-slate-')
    expect(css).not.toContain('oklch(')
  })

  it('matches the snapshot', () => {
    expect(css).toMatchSnapshot()
  })
})

describe('tailwind.css', () => {
  it('exposes chat colours as utilities', () => {
    expect(out['tailwind.css']).toContain('@theme inline {')
    expect(out['tailwind.css']).toContain('--color-author-ai: var(--p-author-ai-bg);')
    expect(out['tailwind.css']).toContain('--color-owner-queue: var(--p-owner-queue);')
    expect(out['tailwind.css']).toContain('--text-heading-xl--line-height')
  })

  it('matches the snapshot', () => {
    expect(out['tailwind.css']).toMatchSnapshot()
  })
})

describe('nuxt-ui.css', () => {
  it('has 11 shades for each of the 7 Nuxt UI semantic colours, with sRGB fallbacks', () => {
    const css = out['nuxt-ui.css']
    for (const name of ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral']) {
      for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
        expect(css).toContain(`--p-palette-${name}-${shade}: #`)
      }
    }
    expect(css).toContain('@supports (color: oklch(0 0 0))')
    expect(css).not.toMatch(/^\s*--ui-[a-z-]+:/m)
  })
})

describe('docs.json', () => {
  const docs = JSON.parse(out['docs.json']) as Array<{
    name: string
    tier: string
    description?: string
    hexLight?: string
    hexDark?: string
    aliasOf: string[]
  }>

  it('documents every non-primitive token with a description', () => {
    const nonPrimitive = docs.filter((d) => d.tier !== 'primitive')
    expect(nonPrimitive.length).toBeGreaterThan(80)
    expect(nonPrimitive.every((d) => d.description)).toBe(true)
  })

  it('resolves chat tokens through to a primitive per mode', () => {
    const ai = docs.find((d) => d.name === 'owner.ai')
    expect(ai?.aliasOf).toEqual(['color.feedback.info', 'color.blue.500'])
    expect(ai?.hexLight).toBe('#2b7fff')
    expect(ai?.hexDark).not.toBe(ai?.hexLight)
  })
})

describe('generated TypeScript', () => {
  it('exports tokens, palettes and the helper', () => {
    expect(out.generatedTs).toContain('export const tokens')
    expect(out.generatedTs).toContain('export const palettes')
    expect(out.generatedTs).toContain('export function cssVar')
  })
})

describe('design-tool files', () => {
  it('keeps references in the DTCG sets and splits modes', () => {
    const f = JSON.parse(out['figma.tokens.json'])
    expect(Object.keys(f)).toEqual(['primitives', 'light', 'dark', 'compact'])
    expect(f.light.owner.ai.$value).toBe('{color.feedback.info}')
    expect(f.dark.color.feedback.primary.$value).toBe('{color.green.400}')
  })

  it('emits Tokens Studio sets', () => {
    const f = JSON.parse(out['figma.tokens-studio.json'])
    expect(f.$metadata.tokenSetOrder).toEqual(['primitives', 'light', 'dark', 'compact'])
    expect(f.primitives.color.white.value).toBe('#ffffff')
    expect(f.light.author.note.bg.value).toBe('rgba({color.feedback.warning}, 0.1)')
  })
})

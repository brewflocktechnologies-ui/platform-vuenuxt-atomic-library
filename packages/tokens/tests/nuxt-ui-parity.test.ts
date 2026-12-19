/**
 * Guards the source of truth: tokens that mirror a Nuxt UI variable must resolve to the same value
 * Nuxt UI uses. Fails after a Nuxt UI upgrade changes its defaults.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { NUXT_UI_PALETTES } from '../build/emit.ts'
import { colorToHex, isColorValue } from '../src/dtcg/index.ts'
import { Resolver } from '../build/model.ts'
import { realTokens } from './helpers.ts'

const runtimeDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../node_modules/@nuxt/ui/dist/runtime',
)
const indexCss = readFileSync(resolve(runtimeDir, 'index.css'), 'utf8')

// Defaults from @nuxt/ui (DEFAULT_COLORS in its ESLint integration and app config).
const NUXT_UI_DEFAULT_COLORS = {
  primary: 'green',
  secondary: 'blue',
  success: 'green',
  info: 'blue',
  warning: 'yellow',
  error: 'red',
  neutral: 'slate',
}

function declarations(selector: RegExp): Record<string, string> {
  const m = selector.exec(indexCss)
  if (!m?.[1]) throw new Error(`Nuxt UI index.css block not found: ${selector}`)
  return Object.fromEntries(
    m[1]
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const i = d.indexOf(':')
        return [d.slice(0, i), d.slice(i + 1)]
      }),
  )
}

const light = declarations(/\.light,:host,:root\{(--ui-text-dimmed[^}]*)\}/)
const dark = declarations(/\.dark\{(--ui-text-dimmed[^}]*)\}/)

const tokens = realTokens()
const r = new Resolver(tokens)

/** Hex of the colour Nuxt UI uses for a `--ui-*` value (`#fff` or `var(--ui-color-neutral-N)`). */
function nuxtUiHex(value: string): string {
  if (value === '#fff') return '#ffffff'
  const m = /^var\(--ui-color-neutral-(\d+)\)$/.exec(value)
  if (!m) throw new Error(`Unexpected Nuxt UI value: ${value}`)
  const t = r.get(`color.${NUXT_UI_DEFAULT_COLORS.neutral}.${m[1]}`, 'light')
  if (!t || !isColorValue(t.value)) throw new Error(`No primitive for ${value}`)
  return colorToHex(t.value)
}

describe('Nuxt UI parity', () => {
  it('uses the same default palettes as Nuxt UI', () => {
    expect(NUXT_UI_PALETTES).toEqual(NUXT_UI_DEFAULT_COLORS)
  })

  const mirrored = tokens.filter((t) => t.ext.nuxtUi && ['light', 'dark'].includes(t.mode))

  it('mirrors a meaningful number of variables', () => {
    expect(mirrored.length).toBeGreaterThanOrEqual(30)
  })

  for (const t of mirrored.filter(
    (x) => !/^--ui-(primary|secondary|success|info|warning|error)$/.test(x.ext.nuxtUi ?? ''),
  )) {
    it(`${t.path} (${t.mode}) equals ${t.ext.nuxtUi}`, () => {
      const mode = t.mode as 'light' | 'dark'
      const nuxt = (mode === 'light' ? light : dark)[t.ext.nuxtUi as string]
      expect(nuxt, `${t.ext.nuxtUi} missing in Nuxt UI ${mode} theme`).toBeDefined()
      const ours = r.resolve(t.value, mode)
      expect(isColorValue(ours)).toBe(true)
      expect(colorToHex(ours as never)).toBe(nuxtUiHex(nuxt as string))
    })
  }

  for (const [name, palette] of Object.entries(NUXT_UI_DEFAULT_COLORS)) {
    if (name === 'neutral') continue
    it(`color.feedback.${name} uses shade 500 in light and 400 in dark`, () => {
      for (const [mode, shade] of [
        ['light', '500'],
        ['dark', '400'],
      ] as const) {
        const t = r.get(`color.feedback.${name}`, mode)
        expect(t?.value).toBe(`{color.${palette}.${shade}}`)
      }
    })
  }

  it('matches --ui-radius', () => {
    const radius = declarations(/:host,:root\{(--ui-header-height[^}]*)\}/)['--ui-radius']
    const base = r.get('radius.base', 'light')
    expect(radius).toBe('0.25rem')
    expect(base?.value).toEqual({ value: 0.25, unit: 'rem' })
  })
})

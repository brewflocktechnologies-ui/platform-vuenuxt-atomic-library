import { converter } from 'culori'
import { themePairs, type ColorOf, type Mode } from './contrast.ts'
import { colorToHex, isColorValue } from './format.ts'
import { Resolver, type Token } from './model.ts'

const toOklch = converter('oklch')

/** Tailwind palettes that are grey rather than a hue. They have no hue to clash with. */
const GREY_CHROMA = 0.06

/** A tenant primary may not sit this close (degrees of OKLCH hue) to success, info, warning or error. */
export const HUE_GUARD_DEGREES = 10

/** The palette Nuxt UI uses for primary by default. It is always allowed. */
export const BASE_PRIMARY = 'green'

const SHADE = { light: 500, dark: 400 } as const

/** Hex colour of a token in a mode. `feedback.primary` can be replaced by a tenant palette at Nuxt UI's shade. */
export function makeColorOf(r: Resolver, mode: Mode, primary?: string): ColorOf {
  return (name) => {
    const path =
      primary && name === 'color.feedback.primary' ? `color.${primary}.${SHADE[mode]}` : name
    const value = r.resolve(r.get(path, mode)?.value, mode)
    if (!isColorValue(value)) throw new Error(`${path} is not a colour`)
    return colorToHex(value)
  }
}

/**
 * Pairs that decide whether a palette is allowed: text on or in the primary colour.
 * Focus indicators depend on primary too, but Nuxt UI's own (primary at 25%) is below 3:1 for every palette,
 * including the default. They are waived in the audit and held to TENANT_FOCUS_MIN instead.
 */
export const isPrimaryPair = (id: string) => id.startsWith('feedback.primary.')

/** A tenant's focus indicator must still be at least this visible (Nuxt UI's default is not far above it). */
export const TENANT_FOCUS_MIN = 1.4

export interface PaletteVerdict {
  allowed: boolean
  reasons: string[]
  hue: number
  /** Ratio of each primary-dependent pair in this palette. */
  ratios: Record<string, { light: number; dark: number }>
}

export interface ThemeData {
  base: string
  hueGuardDegrees: number
  /** What a tenant palette must reach per primary-dependent pair: the default's ratio, capped at the WCAG need. */
  floors: Record<string, { light: number; dark: number }>
  palettes: Record<string, PaletteVerdict>
}

const floor2 = (n: number) => Math.floor(n * 100) / 100

/**
 * Which Tailwind palettes a tenant may use as its primary colour.
 *
 * Nuxt UI's default green does not reach AA in light mode, and the kit must look exactly like Nuxt UI, so
 * the rule is "no worse than the default": for every pair that depends on primary (primary text and text on a
 * solid primary surface) a palette must reach the default's ratio, or the WCAG need
 * if that is lower. A palette also keeps its hue away from the meaning colours (success, info, warning, error).
 */
export function computeThemeData(tokens: Token[]): ThemeData {
  const r = new Resolver(tokens)
  const pairs = (primary?: string) => ({
    light: themePairs(makeColorOf(r, 'light', primary)).filter((p) => isPrimaryPair(p.id)),
    dark: themePairs(makeColorOf(r, 'dark', primary)).filter((p) => isPrimaryPair(p.id)),
  })

  const base = pairs()
  const floors: ThemeData['floors'] = {}
  for (const p of base.light) {
    const d = base.dark.find((x) => x.id === p.id)!
    floors[p.id] = {
      light: Math.min(p.needed, floor2(p.ratio)),
      dark: Math.min(p.needed, floor2(d.ratio)),
    }
  }

  const names = [
    ...new Set(
      tokens
        .filter((t) => t.tier === 'primitive' && /^color\.[a-z]+\.500$/.test(t.path))
        .map((t) => t.path.split('.')[1] as string),
    ),
  ]

  const hueOf = (name: string) => {
    const o = toOklch(makeColorOf(r, 'light')(`color.${name}.500`))
    if (!o) throw new Error(`Cannot read the colour of ${name}`)
    return o
  }
  const meaningHues = (['success', 'info', 'warning', 'error'] as const).map((f) => {
    const name = (r.get(`color.feedback.${f}`, 'light')!.value as string).split('.')[1] as string
    return { name: f, h: hueOf(name).h ?? 0 }
  })

  const palettes: Record<string, PaletteVerdict> = {}
  for (const name of names) {
    const own = pairs(name)
    const reasons: string[] = []
    const ratios: PaletteVerdict['ratios'] = {}
    for (const p of own.light) {
      const d = own.dark.find((x) => x.id === p.id)!
      ratios[p.id] = {
        light: Math.round(p.ratio * 100) / 100,
        dark: Math.round(d.ratio * 100) / 100,
      }
      const f = floors[p.id]!
      if (p.ratio < f.light)
        reasons.push(
          `${p.id} is ${p.ratio.toFixed(2)}:1 in light, below the default's ${f.light}:1`,
        )
      if (d.ratio < f.dark)
        reasons.push(`${p.id} is ${d.ratio.toFixed(2)}:1 in dark, below the default's ${f.dark}:1`)
    }
    const o = hueOf(name)
    if ((o.c ?? 0) >= GREY_CHROMA && name !== BASE_PRIMARY) {
      for (const mh of meaningHues) {
        const d = Math.abs((((((o.h ?? 0) - mh.h) % 360) + 540) % 360) - 180)
        if (d < HUE_GUARD_DEGREES) reasons.push(`hue is within ${HUE_GUARD_DEGREES}° of ${mh.name}`)
      }
    }
    palettes[name] = {
      allowed: name === BASE_PRIMARY || reasons.length === 0,
      reasons,
      hue: Math.round((o.h ?? 0) * 10) / 10,
      ratios,
    }
  }

  return { base: BASE_PRIMARY, hueGuardDegrees: HUE_GUARD_DEGREES, floors, palettes }
}

export function themeTs(data: ThemeData): string {
  const allowed = Object.entries(data.palettes)
    .filter(([, v]) => v.allowed)
    .map(([k]) => k)
  const j = (v: unknown) => JSON.stringify(v, null, 2)
  return (
    '// Generated by packages/tokens/build. Do not edit.\n' +
    `export const basePrimaryPalette = ${j(data.base)} as const\n\n` +
    '/** Tailwind palettes a tenant may choose as its primary colour. The default is always first. */\n' +
    `export const allowedPrimaryPalettes = ${j([data.base, ...allowed.filter((a) => a !== data.base)])} as const\n\n` +
    `export const primaryPaletteVerdicts = ${j(data.palettes)} as const\n\n` +
    `export const primaryContrastFloors = ${j(data.floors)} as const\n`
  )
}

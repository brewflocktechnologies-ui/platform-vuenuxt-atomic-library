import { formatHex, parse } from 'culori'
import { tokens } from '@brewflocktechnologies-ui/ui-tokens'
import {
  floor2,
  hueAndChroma,
  isPrimaryPair,
  TENANT_FOCUS_MIN,
  themePairs,
  type ColorOf,
  type Mode,
  type Pair,
} from '@brewflocktechnologies-ui/ui-tokens/contrast'
import { readColor, formatOklch } from './palette.js'

/** Colours a tenant replaces, by token name (for example `color.feedback.primary`), as any CSS colour. */
export type Overrides = Record<string, string>

const baseValue = (mode: Mode, name: string): string => {
  const value = (tokens[mode] as unknown as Record<string, unknown>)[name]
  if (typeof value !== 'string') throw new Error(`The kit has no colour token ${name}`)
  return value
}

const hexOf = (css: string): string => {
  const parsed = parse(css)
  if (!parsed) throw new Error(`Cannot read the colour ${css}`)
  return formatHex(parsed)
}

const colorOf =
  (mode: Mode, overrides: Overrides): ColorOf =>
  (name) =>
    hexOf(overrides[name] ?? baseValue(mode, name))

/** Every checked pair of text, surface and border colours in a mode, with a tenant's colours put in. */
export const pairsFor = (mode: Mode, overrides: Overrides = {}): Pair[] =>
  themePairs(colorOf(mode, overrides))

const floors: Partial<Record<Mode, Map<string, number>>> = {}

/**
 * What each pair must reach: the kit's default ratio rounded down, capped at the WCAG need. Focus indicators
 * depend on primary too, but Nuxt UI's own is below 3:1 even by default, so they are held to a smaller minimum.
 */
export function floorsFor(mode: Mode): Map<string, number> {
  let map = floors[mode]
  if (!map) {
    map = new Map(
      pairsFor(mode).map((p) => [
        p.id,
        p.group === 'focus'
          ? Math.min(TENANT_FOCUS_MIN, floor2(p.ratio))
          : Math.min(p.needed, floor2(p.ratio)),
      ]),
    )
    floors[mode] = map
  }
  return map
}

export interface Shortfall {
  pair: Pair
  floor: number
}

/** Pairs whose contrast is below its floor. */
export function shortfalls(mode: Mode, overrides: Overrides, onlyPrimary = false): Shortfall[] {
  const floor = floorsFor(mode)
  return pairsFor(mode, overrides)
    .filter((p) => !onlyPrimary || isPrimaryPair(p.id) || p.group === 'focus')
    .map((pair) => ({ pair, floor: floor.get(pair.id) as number }))
    .filter((s) => s.pair.ratio < s.floor)
}

/** True when this colour, used as the primary colour in a mode, keeps every primary pair above its floor. */
export const primaryPasses = (mode: Mode, color: string): boolean =>
  shortfalls(mode, { 'color.feedback.primary': color }, true).length === 0

/** The hue of the kit's success, info, warning and error colours. A tenant's primary must stay away from them. */
export function meaningHues(): Array<{ name: string; h: number }> {
  return (['success', 'info', 'warning', 'error'] as const).map((name) => ({
    name,
    h: hueAndChroma(baseValue('light', `color.feedback.${name}`)).h,
  }))
}

/**
 * The nearest colour, in lightness, that passes (same chroma and hue). Looks darker and lighter and returns the
 * closer one. Undefined when nothing in the range passes.
 */
export function nearestPassing(mode: Mode, brand: string): string | undefined {
  const o = readColor(brand)
  if (!o) return undefined
  for (let step = 1; step <= 100; step++) {
    for (const sign of [-1, 1]) {
      const l = o.l + sign * step * 0.01
      if (l < 0.05 || l > 0.99) continue
      const candidate = formatOklch({ l, c: o.c, h: o.h })
      if (primaryPasses(mode, candidate)) return hexOf(candidate)
    }
  }
  return undefined
}

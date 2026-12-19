import { clampChroma, converter, differenceCiede2000, formatHex, parse } from 'culori'
import curves from './curves.json' with { type: 'json' }

const toOklch = converter('oklch')
const toRgb = converter('rgb')
const toP3 = converter('p3')

/** Under half a step of 8-bit colour, so rounding a colour to three decimals does not count as leaving the gamut. */
const GAMUT_SLACK = 0.002
const fits = ({ r, g, b }: { r: number; g: number; b: number }) =>
  [r, g, b].every((v) => v >= -GAMUT_SLACK && v <= 1 + GAMUT_SLACK)
const deltaE = differenceCiede2000()

export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export type Shade = (typeof SHADES)[number]
/** An OKLCH colour for each of the eleven shades, as literal `oklch(...)` strings. */
export type Scale = Record<Shade, string>

export interface Oklch {
  l: number
  c: number
  h: number
}

/** Reads any CSS colour (hex, rgb, oklch...). Undefined when it is not a colour. */
export function readColor(css: string): Oklch | undefined {
  const parsed = parse(css)
  if (!parsed) return undefined
  const o = toOklch(parsed)
  return { l: o.l, c: o.c ?? 0, h: o.h ?? 0 }
}

const n3 = (n: number) => String(Math.round(n * 1000) / 1000)

/** The literal CSS form of a colour. Tailwind does not emit unused palette variables, so a reference could be empty. */
export const formatOklch = (c: Oklch): string => `oklch(${n3(c.l)} ${n3(c.c)} ${n3(c.h)})`

/**
 * Like formatOklch, but the literal that comes out is inside sRGB. Chroma is rounded down, and then lowered a step
 * at a time while the literal (with lightness and hue rounded too) is still outside, so what is written is what
 * is checked. A brand colour on the edge of the gamut (such as #0c00ea) needs this: rounding alone can leave one
 * channel just below zero.
 */
function formatInGamut(c: Oklch): string {
  let chroma = Math.floor(c.c * 1000) / 1000
  let out = formatOklch({ ...c, c: chroma })
  while (chroma > 0 && !fits(toRgb(parse(out)!))) {
    chroma = Math.max(0, Math.round((chroma - 0.001) * 1000) / 1000)
    out = formatOklch({ ...c, c: chroma })
  }
  return out
}

/** Hex form (sRGB, clamped), used for contrast maths and for messages. */
export const toHex = (css: string): string => {
  const parsed = parse(css)
  if (!parsed) throw new Error(`Cannot read the colour ${css}`)
  return formatHex(parsed)
}

/** Colour difference (CIEDE2000). Under about 1 two colours look the same. */
export const colorDifference = (a: string, b: string): number => deltaE(a, b)

export interface DerivedPalette {
  scale: Scale
  /** The shade that holds the brand colour exactly. */
  pinned: Shade
}

/**
 * Builds the eleven shades from one brand colour, the same way every time.
 *
 * The lightness and chroma curves are the mean of the Tailwind palettes. The brand colour is pinned to the shade
 * whose lightness is closest, and the others follow the curves with the brand's hue. Chroma is scaled by the
 * brand's chroma at the pinned shade, then reduced where a shade falls outside sRGB (lightness and hue are kept).
 */
export function derivePalette(color: string): DerivedPalette {
  const brand = readColor(color)
  if (!brand) throw new Error(`Cannot read the colour ${color}`)
  const lightness = curves.l
  let pinnedIndex = 0
  lightness.forEach((l, i) => {
    if (Math.abs(l - brand.l) < Math.abs((lightness[pinnedIndex] as number) - brand.l))
      pinnedIndex = i
  })
  const curveAtPinned = curves.c[pinnedIndex] as number
  const chromaScale = curveAtPinned > 0 ? brand.c / curveAtPinned : 0

  const scale = {} as Scale
  SHADES.forEach((shade, i) => {
    if (i === pinnedIndex) {
      scale[shade] = formatInGamut(brand)
      return
    }
    const wanted = {
      mode: 'oklch' as const,
      l: lightness[i] as number,
      c: (curves.c[i] as number) * chromaScale,
      h: brand.h,
    }
    // clampChroma stops a little short of exact, and formatInGamut steps down until the written colour really fits.
    scale[shade] = formatInGamut({
      l: wanted.l,
      c: clampChroma(wanted, 'oklch').c ?? 0,
      h: brand.h,
    })
  })
  return { scale, pinned: SHADES[pinnedIndex] as Shade }
}

export interface ScaleCheck {
  /** Shades that are not darker than the one before (50 is the lightest, 950 the darkest). */
  notMonotonic: Shade[]
  /** Shades outside sRGB, which a browser maps to a nearby colour. */
  outsideSrgb: Shade[]
  /** Shades that no screen shows (outside Display P3 as well). */
  outsideDisplay: Shade[]
}

/** Checks a full scale a tenant supplied. */
export function checkScale(scale: Scale): ScaleCheck {
  const notMonotonic: Shade[] = []
  const outsideSrgb: Shade[] = []
  const outsideDisplay: Shade[] = []
  let previous = Infinity
  for (const shade of SHADES) {
    const parsed = parse(scale[shade])
    if (!parsed) continue
    const o = toOklch(parsed)
    if (o.l >= previous - 1e-6) notMonotonic.push(shade)
    previous = o.l
    if (!fits(toRgb(parsed))) outsideSrgb.push(shade)
    if (!fits(toP3(parsed))) outsideDisplay.push(shade)
  }
  return { notMonotonic, outsideSrgb, outsideDisplay }
}

/** OKLCH hue (degrees) and chroma of a colour. */
export function hueAndChromaOf(css: string): { h: number; c: number } {
  const o = readColor(css)
  if (!o) throw new Error(`Cannot read the colour ${css}`)
  return { h: o.h, c: o.c }
}

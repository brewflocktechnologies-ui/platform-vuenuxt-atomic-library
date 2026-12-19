import { converter } from 'culori'

const toOklch = converter('oklch')

/** Tailwind palettes that are grey rather than a hue. They have no hue to clash with. */
export const GREY_CHROMA = 0.06

/** A tenant primary may not sit this close (degrees of OKLCH hue) to success, warning or error. */
export const HUE_GUARD_DEGREES = 10

/**
 * Meaning colours the hue guard does not apply to. Info is exempt so that blue brands are allowed: blue is the
 * most common brand colour and sits within a few degrees of the info colour. An info message always carries text
 * and an icon (colour is never the only signal), so a blue brand button does not make one read as the other.
 */
export const HUE_GUARD_EXEMPT: readonly string[] = ['info']

/** The palette Nuxt UI uses for primary by default. It is always allowed. */
export const BASE_PRIMARY = 'green'

/** The shade Nuxt UI uses for the primary colour in each mode. */
export const PRIMARY_SHADE = { light: 500, dark: 400 } as const

/**
 * Pairs that decide whether a palette is allowed: text on or in the primary colour.
 * Focus indicators depend on primary too, but Nuxt UI's own (primary at 25%) is below 3:1 for every palette,
 * including the default. They are waived in the audit and held to TENANT_FOCUS_MIN instead.
 */
export const isPrimaryPair = (id: string) => id.startsWith('feedback.primary.')

/** A tenant's focus indicator must still be at least this visible (Nuxt UI's default is not far above it). */
export const TENANT_FOCUS_MIN = 1.4

/** Rounds down to 2 decimals, so a floor never asks for more than the default actually reaches. */
export const floor2 = (n: number) => Math.floor(n * 100) / 100

/** Smallest angle in degrees between two hues (0 to 180). */
export const hueDistance = (a: number, b: number): number =>
  Math.abs(((((a - b) % 360) + 540) % 360) - 180)

/** OKLCH hue (degrees) and chroma of any CSS colour. Throws when it cannot be read. */
export function hueAndChroma(color: string): { h: number; c: number } {
  const o = toOklch(color)
  if (!o) throw new Error(`Cannot read the colour ${color}`)
  return { h: o.h ?? 0, c: o.c ?? 0 }
}

/** Names of the meaning colours that a hue is too close to (not the exempt ones). Grey colours have no hue and never clash. */
export function closeMeaningColors(
  color: { h: number; c: number },
  meaning: ReadonlyArray<{ name: string; h: number }>,
): string[] {
  if (color.c < GREY_CHROMA) return []
  return meaning
    .filter(
      (m) => !HUE_GUARD_EXEMPT.includes(m.name) && hueDistance(color.h, m.h) < HUE_GUARD_DEGREES,
    )
    .map((m) => m.name)
}

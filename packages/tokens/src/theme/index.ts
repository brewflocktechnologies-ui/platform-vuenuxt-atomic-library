/**
 * Tenant theming that has no DOM or framework dependency, so a backend can validate a tenant's choice
 * with the same code the browser uses to apply it.
 */
import { palettes, shades } from '../generated/tokens.js'
import {
  allowedPrimaryPalettes,
  basePrimaryPalette,
  primaryContrastFloors,
  primaryPaletteVerdicts,
} from '../generated/theme.js'

export { allowedPrimaryPalettes, basePrimaryPalette, primaryContrastFloors, primaryPaletteVerdicts }

export type PrimaryPalette = (typeof allowedPrimaryPalettes)[number]

/** What the tenant settings endpoint stores. Only a palette name: no free-form colours. */
export interface TenantSeed {
  primary: string
}

export type SeedResult = { ok: true; seed: TenantSeed } | { ok: false; reason: string }

/** The primary colours reviewers and the contrast CI use as sample tenants (the default plus the first allowed). */
export const sampleSeeds: readonly string[] = allowedPrimaryPalettes.slice(0, 11)

export function validateTenantSeed(input: unknown): SeedResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, reason: 'The tenant theme must be an object like { primary: "indigo" }.' }
  }
  const primary = (input as { primary?: unknown }).primary
  if (typeof primary !== 'string') return { ok: false, reason: '`primary` must be a palette name.' }
  if (!(primary in palettes))
    return { ok: false, reason: `"${primary}" is not a Tailwind palette.` }
  const verdict = (
    primaryPaletteVerdicts as Record<string, { allowed: boolean; reasons: readonly string[] }>
  )[primary]
  if (!verdict?.allowed) {
    return {
      ok: false,
      reason: `"${primary}" is not allowed as a primary colour: ${verdict?.reasons.join('; ')}.`,
    }
  }
  return { ok: true, seed: { primary } }
}

export interface TenantTheme {
  primary: string
  /** CSS custom properties to set on :root: --ui-color-primary-50 to -950, as literal OKLCH. */
  cssVars: Record<string, string>
}

/**
 * Literal colour values, not `var(--color-<name>-<n>)`: Tailwind only emits palette variables that a
 * stylesheet uses, so a reference could resolve to nothing at runtime.
 */
export function resolveTenantTheme(seed: TenantSeed): TenantTheme {
  const result = validateTenantSeed(seed)
  if (!result.ok) throw new Error(result.reason)
  const palette = palettes[seed.primary as keyof typeof palettes] as Record<
    string,
    { oklch: string }
  >
  const cssVars: Record<string, string> = {}
  for (const shade of shades)
    cssVars[`--ui-color-primary-${shade}`] = (palette[shade] as { oklch: string }).oklch
  return { primary: seed.primary, cssVars }
}

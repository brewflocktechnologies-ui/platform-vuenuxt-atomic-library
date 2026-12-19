import {
  BASE_PRIMARY,
  closeMeaningColors,
  HUE_GUARD_DEGREES,
  type Mode,
} from '@brewflocktechnologies-ui/ui-tokens/contrast'
import { meaningHues, nearestPassing, shortfalls, type Overrides } from './contrast.js'
import type { ThemeReport } from './contract.js'
import { normalize, type Normalized, type ScaleName } from './normalize.js'
import { hueAndChromaOf } from './palette.js'
import { parse } from './parse.js'
import { problem } from './messages.js'
import { checkPackagePaths } from './assets/archive.js'
import { checkAssets, type AssetsResult } from './assets/check.js'
import type { FontReader } from './assets/font.js'
import type { CheckOptions, PackageFiles, ParsedTheme, Problem } from './types.js'

export interface ValidateOptions extends CheckOptions {
  /** Set when the package was made from a Tailwind palette name. The default palette is exempt from the hue guard. */
  preset?: string
  /** Reads font names and metrics (Node only, see `@brewflocktechnologies-ui/theme-engine/node`). Without it only the font header is checked. */
  fontReader?: FontReader
}

export interface ValidationResult {
  /** True when there is no error. Warnings do not stop a theme. */
  ok: boolean
  errors: Problem[]
  warnings: Problem[]
  report: ThemeReport
  theme?: ParsedTheme
  normalized?: Normalized
  /** Cleaned and hashed logos, favicon, fonts and icons. */
  assets?: AssetsResult
}

export const COLOR_TOKEN: Record<ScaleName, string> = {
  primary: 'color.feedback.primary',
  secondary: 'color.feedback.secondary',
  neutral: 'color.feedback.neutral',
  success: 'color.feedback.success',
  warning: 'color.feedback.warning',
  error: 'color.feedback.error',
  info: 'color.feedback.info',
}

export const ROLE_TOKEN = {
  text: 'color.text.default',
  'text-muted': 'color.text.muted',
  bg: 'color.bg.default',
  'bg-elevated': 'color.bg.elevated',
  border: 'color.border.default',
} as const

/** The kit's colour tokens a tenant replaces, in one mode. */
export function overridesFor(n: Normalized, mode: Mode): Overrides {
  const out: Overrides = {}
  for (const [name, use] of Object.entries(n.scales) as Array<
    [ScaleName, NonNullable<Normalized['scales'][ScaleName]>]
  >) {
    const u = use[mode]
    out[COLOR_TOKEN[name]] = u.scale[u.shade]
  }
  for (const [role, value] of Object.entries(n.colors) as Array<
    [keyof typeof ROLE_TOKEN, { light: string; dark: string }]
  >)
    out[ROLE_TOKEN[role]] = value[mode]
  return out
}

function contrastProblems(n: Normalized): Problem[] {
  const out: Problem[] = []
  for (const mode of ['light', 'dark'] as const) {
    for (const { pair, floor } of shortfalls(mode, overridesFor(n, mode))) {
      let suggestion: string | undefined
      const primary = n.scales.primary?.[mode]
      if (primary && pair.id.startsWith('feedback.primary.')) {
        const hex = nearestPassing(mode, primary.scale[primary.shade])
        if (hex)
          suggestion = `In ${mode} mode, a colour such as ${hex} keeps this pair above ${floor}:1.`
      }
      out.push(
        problem(
          'contrast-too-low',
          {
            use: pair.use.charAt(0).toUpperCase() + pair.use.slice(1),
            ratio: pair.ratio.toFixed(2),
            mode,
            needed: floor,
          },
          { path: pair.id, suggestion },
        ),
      )
    }
  }
  return out
}

function hueProblems(n: Normalized, preset: string | undefined): Problem[] {
  const primary = n.scales.primary
  if (!primary || preset === BASE_PRIMARY) return []
  const names = closeMeaningColors(hueAndChromaOf(primary.light.hueColor), meaningHues())
  if (names.length === 0) return []
  return [
    problem(
      'hue-too-close',
      { names: names.join(' and '), degrees: HUE_GUARD_DEGREES },
      { path: 'color.action.primary' },
    ),
  ]
}

const unique = (problems: Problem[]): Problem[] => {
  const seen = new Set<string>()
  return problems.filter((p) => {
    const key = `${p.code}|${p.path ?? ''}|${p.file ?? ''}|${p.message}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Runs every check in order and keeps going after a failure, so a tenant sees all the problems at once:
 * the manifest and tokens, aliases, the canonical model and policy, contrast, hue and limits.
 */
export function validate(files: PackageFiles, options: ValidateOptions = {}): ValidationResult {
  const stage = options.stage ?? 'a'
  const parsed = parse(files)
  const problems: Problem[] = [...parsed.problems]
  const empty: ThemeReport = { mapped: [], defaulted: [], unknown: [], warnings: [] }
  if (!parsed.theme) return finish(problems, empty)

  const theme = parsed.theme
  if (options.tenantId && theme.manifest.tenantId !== options.tenantId)
    problems.push(
      problem(
        'manifest-invalid',
        {
          reason: `tenantId is "${theme.manifest.tenantId}" but this upload is for "${options.tenantId}"`,
        },
        { path: 'tenantId', file: 'manifest.json' },
      ),
    )

  const { normalized, problems: normalizeProblems } = normalize(theme, { stage })
  problems.push(...normalizeProblems)
  problems.push(...contrastProblems(normalized))
  problems.push(...hueProblems(normalized, options.preset))
  problems.push(...checkPackagePaths(Object.keys(files)))
  const assets = checkAssets(files, theme.manifest, {
    fontReader: options.fontReader,
    fontStacks: normalized.fonts,
  })
  problems.push(...assets.problems)

  const report: ThemeReport = {
    mapped: [...normalized.mapped].sort(),
    defaulted: [...normalized.defaulted].sort(),
    unknown: normalized.unknown,
    warnings: [],
  }
  return { ...finish(problems, report), theme, normalized, assets }
}

function finish(problems: Problem[], report: ThemeReport): ValidationResult {
  const all = unique(problems)
  const errors = all.filter((p) => p.severity === 'error')
  const warnings = all.filter((p) => p.severity === 'warning')
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    report: {
      ...report,
      warnings: warnings.map((w) => ({
        code: w.code,
        message: w.message,
        ...(w.path ? { path: w.path } : {}),
      })),
    },
  }
}

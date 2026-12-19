import { colorToCss, isColorValue, refPath } from '@brewflocktechnologies-ui/ui-tokens/dtcg'
import { PRIMARY_SHADE } from '@brewflocktechnologies-ui/ui-tokens/contrast'
import { primaryPasses } from './contrast.js'
import type { Density, Stage } from './contract.js'
import { isApprovedFontFamily } from './assets/fonts.js'
import { problem } from './messages.js'
import {
  checkScale,
  derivePalette,
  formatOklch,
  readColor,
  SHADES,
  type Scale,
  type Shade,
} from './palette.js'
import type { ParsedTheme, Problem, ResolvedMap, ResolvedToken } from './types.js'

/** The widest corner radius a tenant may set, in CSS px. */
export const RADIUS_MAX_PX = 16

export type ScaleName =
  'primary' | 'secondary' | 'neutral' | 'success' | 'warning' | 'error' | 'info'

/** One colour scale as used in one mode: the eleven shades and which one Nuxt UI reads. */
export interface ScaleUse {
  scale: Scale
  /** The shade `--ui-<name>` points at in this mode. */
  shade: Shade
  /** The colour whose hue is checked: the brand colour, or shade 500 of a supplied scale. */
  hueColor: string
  how: 'supplied' | 'derived'
}

export type ColorRole = 'text' | 'text-muted' | 'bg' | 'bg-elevated' | 'border'

export interface Normalized {
  stage: Stage
  scales: Partial<Record<ScaleName, { light: ScaleUse; dark: ScaleUse }>>
  /** Plain colours (stage B), as `oklch(...)`, per mode. */
  colors: Partial<Record<ColorRole, { light: string; dark: string }>>
  radiusPx?: number
  fonts: { sans?: string[]; mono?: string[] }
  density: Density
  /** Canonical paths the tenant supplied. */
  mapped: string[]
  /** Canonical paths filled from the Nuxt UI baseline. */
  defaulted: string[]
  /** Tenant tokens that are no part of the contract. */
  unknown: string[]
}

interface StageBGroup {
  prefix: string
  what: string
}

/** What stage A refuses, and how a message names it. */
const STAGE_B_GROUPS: StageBGroup[] = [
  { prefix: 'color.action.secondary', what: 'the secondary colour' },
  { prefix: 'color.neutral', what: 'neutral colours' },
  { prefix: 'color.text', what: 'neutral colours' },
  { prefix: 'color.surface', what: 'neutral colours' },
  { prefix: 'color.border', what: 'neutral colours' },
  { prefix: 'color.feedback', what: 'feedback colours' },
]

const underPrefix = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}.`)

/** Scale roles and the canonical path each one is read from. Stage A reads only `primary`. */
const SCALE_PATHS: Array<{ name: ScaleName; path: string; stage: Stage }> = [
  { name: 'primary', path: 'color.action.primary', stage: 'a' },
  { name: 'secondary', path: 'color.action.secondary', stage: 'b' },
  { name: 'neutral', path: 'color.neutral', stage: 'b' },
  { name: 'success', path: 'color.feedback.success', stage: 'b' },
  { name: 'warning', path: 'color.feedback.warning', stage: 'b' },
  { name: 'error', path: 'color.feedback.error', stage: 'b' },
  { name: 'info', path: 'color.feedback.info', stage: 'b' },
]

const COLOR_PATHS: Array<{ role: ColorRole; path: string }> = [
  { role: 'text', path: 'color.text.default' },
  { role: 'text-muted', path: 'color.text.muted' },
  { role: 'bg', path: 'color.surface.default' },
  { role: 'bg-elevated', path: 'color.surface.elevated' },
  { role: 'border', path: 'color.border.default' },
]

const asCss = (v: unknown): string | undefined => {
  if (isColorValue(v)) return colorToCss(v)
  return typeof v === 'string' ? v : undefined
}

const fail = (path: string, reason: string, t?: ResolvedToken): Problem =>
  problem('required-token-invalid', { path, reason }, { path, file: t?.file, line: t?.line })

type Found =
  | { kind: 'none' }
  | { kind: 'invalid'; problem: Problem }
  | { kind: 'color'; css: string; token: ResolvedToken }
  | { kind: 'scale'; scale: Scale }

/** Finds a scale or a single colour at a canonical path in one mode. */
function findScale(map: ResolvedMap, target: string, canonical: string): Found {
  const children = SHADES.map((s) => map.get(`${target}.${s}`))
  const present = children.filter((c): c is ResolvedToken => c !== undefined)
  if (present.length === SHADES.length) {
    const scale = {} as Scale
    for (const [i, shade] of SHADES.entries()) {
      const t = children[i] as ResolvedToken
      const css = t.type === 'color' ? asCss(t.value) : undefined
      const o = css ? readColor(css) : undefined
      if (!o)
        return {
          kind: 'invalid',
          problem: fail(`${canonical}.${shade}`, `it must be a colour, found a ${t.type}`, t),
        }
      scale[shade] = formatOklch(o)
    }
    return { kind: 'scale', scale }
  }
  if (present.length > 0) {
    const missing = SHADES.filter((_, i) => !children[i])
    return {
      kind: 'invalid',
      problem: fail(
        canonical,
        `a scale needs all eleven shades (missing ${missing.join(', ')})`,
        present[0],
      ),
    }
  }
  const single = map.get(target)
  if (!single) return { kind: 'none' }
  const css = single.type === 'color' ? asCss(single.value) : undefined
  if (!css || !readColor(css))
    return {
      kind: 'invalid',
      problem: fail(
        canonical,
        `it must be a colour or a scale of eleven colours, found a ${single.type}`,
        single,
      ),
    }
  return { kind: 'color', css, token: single }
}

/** The shades a supplied or derived palette uses. Supplied scales keep Nuxt UI's 500 and 400. */
function useOf(
  found: Extract<Found, { kind: 'scale' | 'color' }>,
  mode: 'light' | 'dark',
): ScaleUse {
  if (found.kind === 'scale')
    return {
      scale: found.scale,
      shade: PRIMARY_SHADE[mode],
      hueColor: found.scale[500],
      how: 'supplied',
    }
  const derived = derivePalette(found.css)
  return {
    scale: derived.scale,
    shade: derived.pinned,
    hueColor: derived.scale[derived.pinned],
    how: 'derived',
  }
}

/**
 * Picks the dark-mode shade of a derived primary: the nearest step lighter than the brand colour that keeps the
 * text and surface pairs above their floors. Dark surfaces need lighter colours, as Nuxt UI's 400 is lighter
 * than its 500. When none passes the nearest step is used and the contrast check reports it.
 */
function darkShadeFor(scale: Scale, pinned: Shade): Shade {
  const index = SHADES.indexOf(pinned)
  const candidates = SHADES.slice(0, Math.max(index, 1)).reverse()
  const first = candidates[0] ?? pinned
  return candidates.find((s) => primaryPasses('dark', scale[s])) ?? first
}

export interface NormalizeResult {
  normalized: Normalized
  problems: Problem[]
}

/** Maps a parsed theme onto the canonical model: mapped, defaulted or an error, never dropped silently. */
export function normalize(theme: ParsedTheme, options: { stage: Stage }): NormalizeResult {
  const { stage } = options
  const problems: Problem[] = []
  const mappings = theme.manifest.mappings ?? {}
  const mapped: string[] = []
  const defaulted: string[] = []
  const used = new Set<string>()
  const out: Normalized = {
    stage,
    scales: {},
    colors: {},
    fonts: {},
    density: theme.manifest.density ?? 'comfortable',
    mapped,
    defaulted,
    unknown: [],
  }

  // Stage policy: a stage B path in a stage A tenant is an error, whether written directly or mapped.
  const stageBPaths = new Set<string>()
  if (stage === 'a') {
    const seen = new Set<string>()
    const refuse = (path: string, token?: { file?: string; line?: number }, shown = path) => {
      const group = STAGE_B_GROUPS.find((g) => underPrefix(path, g.prefix))
      if (!group || seen.has(shown)) return
      seen.add(shown)
      stageBPaths.add(shown)
      problems.push(
        problem(
          'policy-stage',
          { what: group.what, path: shown },
          { path: shown, file: token?.file, line: token?.line },
        ),
      )
    }
    for (const t of theme.tokens) refuse(t.path, t)
    for (const key of Object.keys(mappings)) refuse(key, undefined, `mappings.${key}`)
  }

  const targetOf = (canonical: string) => refPath(mappings[canonical]) ?? canonical
  const modes = ['light', 'dark'] as const

  // Scales and plain colours
  for (const entry of SCALE_PATHS) {
    if (entry.stage === 'b' && stage === 'a') continue
    const target = targetOf(entry.path)
    const found = modes.map((m) => findScale(theme.resolved[m], target, entry.path))
    const bad = found.find((f): f is Extract<Found, { kind: 'invalid' }> => f.kind === 'invalid')
    if (bad) {
      if (!problems.some((p) => p.path === bad.problem.path && p.code === bad.problem.code))
        problems.push(bad.problem)
      continue
    }
    const [light, dark] = found as [Found, Found]
    if (light.kind === 'invalid' || dark.kind === 'invalid') continue
    if (light.kind === 'none' && dark.kind === 'none') {
      if (
        mappings[entry.path] !== undefined &&
        !problems.some((p) => p.path === `mappings.${entry.path}`)
      )
        problems.push(
          problem(
            'alias-missing',
            { path: `mappings.${entry.path}`, target },
            { path: `mappings.${entry.path}`, file: 'manifest.json' },
          ),
        )
      else defaulted.push(entry.path)
      continue
    }
    if (light.kind === 'none' || dark.kind === 'none') {
      // Present in one mode file only: the other mode inherits the base value, so this cannot happen for base tokens.
      defaulted.push(entry.path)
      continue
    }
    mapped.push(entry.path)
    used.add(target)
    for (const s of SHADES) used.add(`${target}.${s}`)
    const lightUse = useOf(light, 'light')
    const darkBase = useOf(dark, 'dark')
    const darkUse: ScaleUse =
      entry.name === 'primary' && darkBase.how === 'derived'
        ? { ...darkBase, shade: darkShadeFor(darkBase.scale, darkBase.shade) }
        : darkBase
    out.scales[entry.name] = { light: lightUse, dark: darkUse }
    if (lightUse.how === 'supplied') {
      const check = checkScale(lightUse.scale)
      if (check.notMonotonic.length)
        problems.push(
          problem(
            'palette-not-monotonic',
            { path: entry.path, shades: check.notMonotonic.join(', ') },
            {
              path: entry.path,
              file: theme.resolved.light.get(`${target}.${check.notMonotonic[0]}`)?.file,
              line: theme.resolved.light.get(`${target}.${check.notMonotonic[0]}`)?.line,
            },
          ),
        )
      const out2 = check.outsideDisplay
      if (out2.length)
        problems.push(
          problem(
            'palette-out-of-gamut',
            { path: entry.path, shades: out2.join(', ') },
            { path: entry.path },
          ),
        )
    }
  }

  if (stage === 'b') {
    for (const entry of COLOR_PATHS) {
      const target = targetOf(entry.path)
      const per = modes.map((m) => theme.resolved[m].get(target))
      if (!per[0] || !per[1]) {
        defaulted.push(entry.path)
        continue
      }
      const css = per.map((t) => (t && t.type === 'color' ? asCss(t.value) : undefined))
      const parsed = css.map((c) => (c ? readColor(c) : undefined))
      if (!parsed[0] || !parsed[1]) {
        problems.push(fail(entry.path, `it must be a colour, found a ${per[0].type}`, per[0]))
        continue
      }
      used.add(target)
      mapped.push(entry.path)
      out.colors[entry.role] = { light: formatOklch(parsed[0]), dark: formatOklch(parsed[1]) }
    }
  }

  // Radius
  {
    const target = targetOf('shape.radius.md')
    const t = theme.resolved.light.get(target)
    if (!t) defaulted.push('shape.radius.md')
    else if (
      t.type !== 'dimension' ||
      !(t.value as { unit: string }).unit ||
      !['px', 'rem'].includes((t.value as { unit: string }).unit)
    ) {
      problems.push(
        fail('shape.radius.md', `it must be a length in px or rem, found a ${t.type}`, t),
      )
    } else {
      const { value, unit } = t.value as { value: number; unit: 'px' | 'rem' }
      const px = unit === 'rem' ? value * 16 : value
      used.add(target)
      mapped.push('shape.radius.md')
      out.radiusPx = px
      if (px < 0 || px > RADIUS_MAX_PX)
        problems.push(
          problem(
            'radius-out-of-range',
            { value: `${value}${unit}`, max: RADIUS_MAX_PX },
            {
              path: 'shape.radius.md',
              file: t.file,
              line: t.line,
              suggestion: `Use ${Math.min(Math.max(px, 0), RADIUS_MAX_PX)}px.`,
            },
          ),
        )
    }
  }

  // Font families
  for (const [key, role] of [
    ['typography.family.sans', 'sans'],
    ['typography.family.mono', 'mono'],
  ] as const) {
    const target = targetOf(key)
    const t = theme.resolved.light.get(target)
    if (!t) {
      defaulted.push(key)
      continue
    }
    if (t.type !== 'fontFamily') {
      problems.push(fail(key, `it must be a font family, found a ${t.type}`, t))
      continue
    }
    const families = (Array.isArray(t.value) ? t.value : [t.value]).map(String)
    used.add(target)
    mapped.push(key)
    out.fonts[role] = families
    const uploaded = new Set((theme.manifest.assets?.fonts ?? []).map((f) => f.family))
    for (const family of families)
      if (!isApprovedFontFamily(family) && !uploaded.has(family))
        problems.push(
          problem(
            'font-family-not-approved',
            { family, path: key },
            { path: key, file: t.file, line: t.line },
          ),
        )
  }

  // Density comes from the manifest.
  if (theme.manifest.density) mapped.push('density.default')
  else defaulted.push('density.default')

  // Tokens that nothing used: kept in the source hash, reported, never applied. A token that a used token
  // points at, or a shade inside a used group, is part of the theme.
  const partOfTheme = new Set<string>()
  for (const path of used)
    for (const map of [theme.resolved.light, theme.resolved.dark]) {
      let p: string | undefined = path
      const seen = new Set<string>()
      while (p && !seen.has(p)) {
        seen.add(p)
        partOfTheme.add(p)
        p = map.get(p)?.aliasOf
      }
    }
  const unknown = new Set<string>()
  for (const t of theme.tokens) {
    if (stageBPaths.has(t.path) || partOfTheme.has(t.path)) continue
    if ([...used].some((u) => t.path.startsWith(`${u}.`))) continue
    unknown.add(t.path)
  }
  out.unknown = [...unknown].sort()
  for (const path of out.unknown) {
    const t = theme.tokens.find((x) => x.path === path)
    problems.push(problem('token-unused', { path }, { path, file: t?.file, line: t?.line }))
  }

  return { normalized: out, problems }
}

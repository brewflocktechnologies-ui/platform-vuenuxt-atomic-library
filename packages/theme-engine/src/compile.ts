import { fontFamilyToCss } from '@brewflocktechnologies-ui/ui-tokens/dtcg'
import { gzipSync } from 'fflate'
import { CONTRACT, CSS_GZIP_LIMIT, type ArtifactFont, type ThemeArtifact } from './contract.js'
import { problem } from './messages.js'
import type { Normalized, ScaleName } from './normalize.js'
import { SHADES } from './palette.js'
import { sha256Hex } from './sha256.js'
import type { PackageFiles, Problem } from './types.js'
import { validate, type ValidateOptions } from './validate.js'

type Vars = Record<string, string>

export type CompileResult =
  | {
      ok: true
      artifact: ThemeArtifact
      warnings: Problem[]
      /** Files to store next to the artefact, by stored name: cleaned images and fonts. */
      outputs: Record<string, Uint8Array>
    }
  | { ok: false; errors: Problem[]; warnings: Problem[] }

export const ROLE_VAR = {
  text: '--ui-text',
  'text-muted': '--ui-text-muted',
  bg: '--ui-bg',
  'bg-elevated': '--ui-bg-elevated',
  border: '--ui-border',
} as const

/**
 * The only values the compiler may write. Every value is built from typed data and then checked against these
 * shapes, so a hostile token cannot put `url()`, `@import` or a stray selector into a stylesheet.
 */
const SAFE_VALUE = [
  /^oklch\(\d(?:\.\d+)? \d(?:\.\d+)? \d{1,3}(?:\.\d+)?\)$/,
  /^-?\d+(?:\.\d+)?(?:px|rem)$/,
  /^var\(--ui-color-[a-z]+-\d{2,3}\)$/,
  /^(?:"[A-Za-z0-9 _-]+"|[A-Za-z0-9_-]+)(?:, (?:"[A-Za-z0-9 _-]+"|[A-Za-z0-9_-]+))*$/,
]
const SAFE_NAME = /^--(?:ui|font)-[a-z0-9-]+$/

/** Throws when a name or value is not one the compiler writes. A bug in the compiler, never a tenant error. */
export function assertSafeVars(vars: Vars): void {
  for (const [name, value] of Object.entries(vars)) {
    if (!SAFE_NAME.test(name)) throw new Error(`Unsafe CSS variable name: ${name}`)
    if (!SAFE_VALUE.some((r) => r.test(value))) throw new Error(`Unsafe value for ${name}`)
  }
}

const sorted = (v: Vars): Vars =>
  Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`

/** CSS variables for a normalised theme. Only what the tenant changes: defaulted paths write nothing. */
export function buildVars(n: Normalized, fonts: readonly ArtifactFont[] = []): ArtifactVars {
  const shared: Vars = {}
  const light: Vars = {}
  const dark: Vars = {}
  for (const [name, use] of Object.entries(n.scales) as Array<
    [ScaleName, NonNullable<Normalized['scales'][ScaleName]>]
  >) {
    const same = SHADES.every((s) => use.light.scale[s] === use.dark.scale[s])
    for (const s of SHADES) {
      const key = `--ui-color-${name}-${s}`
      if (same) shared[key] = use.light.scale[s]
      else {
        light[key] = use.light.scale[s]
        dark[key] = use.dark.scale[s]
      }
    }
    if (name !== 'neutral') {
      light[`--ui-${name}`] = `var(--ui-color-${name}-${use.light.shade})`
      dark[`--ui-${name}`] = `var(--ui-color-${name}-${use.dark.shade})`
    }
  }
  for (const [role, value] of Object.entries(n.colors) as Array<
    [keyof typeof ROLE_VAR, { light: string; dark: string }]
  >) {
    light[ROLE_VAR[role]] = value.light
    dark[ROLE_VAR[role]] = value.dark
  }
  if (n.radiusPx !== undefined) shared['--ui-radius'] = rem(n.radiusPx)
  // An uploaded font is followed by its adjusted fallback, so the page does not move when the font arrives.
  const withFallbacks = (stack: string[]) =>
    stack.flatMap((f) => {
      const fallback = fonts.find((x) => x.family === f)?.fallback?.family
      return fallback ? [f, fallback] : [f]
    })
  if (n.fonts.sans) shared['--font-sans'] = fontFamilyToCss(withFallbacks(n.fonts.sans))
  if (n.fonts.mono) shared['--font-mono'] = fontFamilyToCss(withFallbacks(n.fonts.mono))
  const vars = { shared: sorted(shared), light: sorted(light), dark: sorted(dark) }
  assertSafeVars(vars.shared)
  assertSafeVars(vars.light)
  assertSafeVars(vars.dark)
  return vars
}

export type ArtifactVars = ThemeArtifact['vars']

/**
 * Validates and compiles a package. Same input, same artefact: keys are sorted, nothing in the hashed part
 * depends on the time or the machine, and `revision` is a hash of the output.
 */
export function compile(
  files: PackageFiles,
  options: ValidateOptions & { cssGzipLimit?: number } = {},
): CompileResult {
  const result = validate(files, options)
  if (!result.ok || !result.theme || !result.normalized)
    return { ok: false, errors: result.errors, warnings: result.warnings }
  const { theme, normalized } = result
  const found = result.assets
  const assets = found?.assets ?? []
  const fonts = found?.fonts ?? []
  const icons = found?.icons ?? []
  const vars = buildVars(normalized, fonts)
  const content = {
    contract: CONTRACT.canonical,
    stage: normalized.stage,
    density: normalized.density,
    vars,
    assets,
    fonts,
    icons,
  }
  const artifact: ThemeArtifact = {
    schema: CONTRACT.artifact,
    tenantId: theme.manifest.tenantId,
    name: theme.manifest.name,
    revision: sha256Hex(JSON.stringify(content)).slice(0, 16),
    contract: CONTRACT.canonical,
    stage: normalized.stage,
    source: { hash: theme.sourceHash, dtcg: CONTRACT.dtcg },
    density: normalized.density,
    vars,
    assets,
    ...(fonts.length ? { fonts } : {}),
    ...(icons.length ? { icons } : {}),
    report: result.report,
  }
  // The stylesheet is what every page of the tenant loads, so its weight is limited.
  const cssGzipBytes = gzipSync(new TextEncoder().encode(compileToCss(artifact)), {
    level: 9,
  }).length
  const limit = options.cssGzipLimit ?? CSS_GZIP_LIMIT
  if (cssGzipBytes > limit)
    return {
      ok: false,
      errors: [
        problem('css-too-large', {
          size: (cssGzipBytes / 1024).toFixed(1),
          max: Math.round((limit / 1024) * 10) / 10,
        }),
      ],
      warnings: result.warnings,
    }
  artifact.report = { ...artifact.report, cssGzipBytes }
  return { ok: true, artifact, warnings: result.warnings, outputs: found?.outputs ?? {} }
}

export interface CssOptions {
  /** `:root` (default) for a whole document, or `[data-theme-scope="<id>"]` for one part of a page. */
  selector?: string
}

const SCOPE = /^\[data-theme-scope="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]"\]$/

const block = (selector: string, vars: Vars): string =>
  Object.keys(vars).length === 0
    ? ''
    : `${selector} {\n${Object.entries(vars)
        .map(([k, v]) => `  ${k}: ${v};`)
        .join('\n')}\n}\n`

/**
 * Stylesheet text for an artefact. In document mode the mode rules match Nuxt UI's own (`:root, .light` and
 * `.dark`). In scoped mode the scope element must itself carry the `light` or `dark` class.
 */
export function compileToCss(
  artifact: Pick<ThemeArtifact, 'tenantId' | 'revision' | 'vars'>,
  options: CssOptions = {},
): string {
  const selector = options.selector ?? ':root'
  const document = selector === ':root'
  if (!document && !SCOPE.test(selector)) throw new Error(`Unsafe CSS selector: ${selector}`)
  assertSafeVars(artifact.vars.shared)
  assertSafeVars(artifact.vars.light)
  assertSafeVars(artifact.vars.dark)
  const blocks = document
    ? [
        block(':root', artifact.vars.shared),
        block(':root, .light', artifact.vars.light),
        block('.dark', artifact.vars.dark),
      ]
    : [
        block(selector, artifact.vars.shared),
        block(`${selector}.light`, artifact.vars.light),
        block(`${selector}.dark`, artifact.vars.dark),
      ]
  return `/* theme ${artifact.tenantId} ${artifact.revision} */\n${blocks.filter(Boolean).join('\n')}`
}

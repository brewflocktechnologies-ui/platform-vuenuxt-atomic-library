import { problem } from '../messages.js'
import type { ArtifactFont, ArtifactAsset, ManifestFont } from '../contract.js'
import type { Problem } from '../types.js'
import { assetUrl } from './hash.js'
import { ASSET_LIMITS } from './limits.js'

/** What the engine needs to know about a font. Read by a font parser in Node (`@…/theme-engine/node`), never in a browser. */
export interface FontInfo {
  unitsPerEm: number
  ascent: number
  /** Positive number: how far the font reaches below the baseline. */
  descent: number
  lineGap: number
  xAvgCharWidth: number
  /** OS/2 weight class, 100 to 900. */
  weightClass: number
  /** Present for a variable font: the weights it covers. */
  weightRange?: { min: number; max: number }
  /** The font asks not to be embedded (OS/2 fsType restricted licence). */
  embeddingRestricted: boolean
}

export type FontReader = (bytes: Uint8Array) => FontInfo

const u32 = (b: Uint8Array, i: number) =>
  (((b[i] as number) << 24) |
    ((b[i + 1] as number) << 16) |
    ((b[i + 2] as number) << 8) |
    (b[i + 3] as number)) >>>
  0
const tag = (b: Uint8Array) => String.fromCharCode(...b.subarray(0, 4))

export interface FontCheck {
  problems: Problem[]
  info?: FontInfo
}

/**
 * Checks a font file. The header is read here, in plain code, so a hostile file is refused before any parser sees
 * it: the signature, the length, the number of tables and the size the font claims to unpack to. The font parser
 * (`reader`) then reads the names and metrics, in Node only.
 */
export function checkFont(
  bytes: Uint8Array,
  declared: ManifestFont,
  reader?: FontReader,
): FontCheck {
  const path = declared.file
  const fail = (reason: string): FontCheck => ({
    problems: [problem('font-not-woff2', { file: path, reason }, { path })],
  })
  if (bytes.length > ASSET_LIMITS.font.maxBytesPerFile)
    return {
      problems: [
        problem(
          'file-too-large',
          { file: path, limit: `${ASSET_LIMITS.font.maxBytesPerFile / 1024} KB` },
          { path },
        ),
      ],
    }
  if (bytes.length < 48) return fail('the file is too small to be a font')
  const signature = tag(bytes)
  if (signature !== 'wOF2') {
    const known =
      signature === 'wOFF' ||
      signature === 'OTTO' ||
      signature === 'true' ||
      u32(bytes, 0) === 0x00010000
    return fail(
      known
        ? `only .woff2 files are accepted, and this one is ${signature === 'wOFF' ? 'WOFF' : 'TrueType or OpenType'}`
        : 'the file is not a font',
    )
  }
  if (u32(bytes, 8) !== bytes.length) return fail('the file is damaged or cut short')
  const numTables = ((bytes[12] as number) << 8) | (bytes[13] as number)
  if (numTables < 1 || numTables > ASSET_LIMITS.font.maxTables)
    return fail('the font has an unusual number of tables')
  if (u32(bytes, 16) > ASSET_LIMITS.font.maxSfntBytes)
    return fail('the font unpacks to more than 2 MB')

  if (declared.licence === undefined)
    return { problems: [problem('font-licence-missing', { family: declared.family }, { path })] }
  if (!reader) return { problems: [] }

  let info: FontInfo
  try {
    info = reader(bytes)
  } catch {
    return fail('the font could not be read')
  }
  const problems: Problem[] = []
  if (info.embeddingRestricted)
    problems.push(problem('font-embedding-restricted', { family: declared.family }, { path }))
  const range = info.weightRange
  const matches = range
    ? declared.weight >= range.min && declared.weight <= range.max
    : info.weightClass === declared.weight
  if (!matches)
    problems.push(
      problem(
        'font-metadata-mismatch',
        {
          family: declared.family,
          declared: declared.weight,
          found: range ? `${range.min} to ${range.max}` : info.weightClass,
        },
        { path },
      ),
    )
  return { problems, info }
}

/** Metrics of the system fonts used as fallbacks, from the font files themselves (units per em 2048). */
export const FALLBACK_METRICS = {
  Arial: { unitsPerEm: 2048, ascent: 1854, descent: 434, lineGap: 67, xAvgCharWidth: 904 },
  'Times New Roman': {
    unitsPerEm: 2048,
    ascent: 1825,
    descent: 443,
    lineGap: 87,
    xAvgCharWidth: 819,
  },
  'Courier New': { unitsPerEm: 2048, ascent: 1705, descent: 615, lineGap: 0, xAvgCharWidth: 1229 },
} as const

export type FallbackName = keyof typeof FALLBACK_METRICS

export interface FallbackFace {
  /** Family name of the adjusted fallback, for example `Brand Sans Fallback`. */
  family: string
  /** The system font it is built from. */
  local: FallbackName
  sizeAdjust: number
  ascentOverride: number
  descentOverride: number
  lineGapOverride: number
}

const pct = (n: number) => Math.round(n * 10000) / 100

/**
 * Overrides that make a system font take the same room as the web font, so the swap moves nothing.
 * `size-adjust` matches the average character width. The vertical metrics are divided by it, as the browser
 * scales them again after applying it.
 */
export function fallbackFace(family: string, info: FontInfo, local: FallbackName): FallbackFace {
  const fb = FALLBACK_METRICS[local]
  const sizeAdjust = info.xAvgCharWidth / info.unitsPerEm / (fb.xAvgCharWidth / fb.unitsPerEm)
  const scale = info.unitsPerEm * sizeAdjust
  return {
    family: `${family} Fallback`,
    local,
    sizeAdjust: pct(sizeAdjust),
    ascentOverride: pct(info.ascent / scale),
    descentOverride: pct(info.descent / scale),
    lineGapOverride: pct(info.lineGap / scale),
  }
}

/** Picks the system font whose shape is closest to the stack the tenant wrote. */
export function fallbackFor(stack: readonly string[]): FallbackName {
  if (stack.some((f) => f === 'monospace' || f === 'ui-monospace' || f === 'Courier New'))
    return 'Courier New'
  if (stack.includes('serif') && !stack.includes('sans-serif')) return 'Times New Roman'
  if (stack.some((f) => f === 'Georgia' || f === 'Times New Roman')) return 'Times New Roman'
  return 'Arial'
}

export interface FontCssInput {
  tenantId: string
  revision: string
  fonts: readonly ArtifactFont[]
  assets: readonly ArtifactAsset[]
}

const fontUrl = (base: string, i: FontCssInput, stored: string) =>
  assetUrl(base, i.tenantId, i.revision, stored)

/**
 * `@font-face` rules for a theme's fonts, each with `font-display: swap`, and for each family a fallback face
 * built from a system font. This is the only place a theme writes a `url()`, and it is built from the hashed
 * file name, never from tenant text.
 */
export function compileFontFaces(input: FontCssInput, options: { baseUrl?: string } = {}): string {
  const base = options.baseUrl ?? '/themes'
  const out: string[] = []
  const done = new Set<string>()
  for (const f of input.fonts) {
    const asset = input.assets.find((a) => a.kind === 'font' && a.path === f.asset)
    if (!asset) continue
    out.push(
      `@font-face {\n  font-family: "${f.family}";\n  font-style: ${f.style};\n  font-weight: ${f.weight};\n  font-display: swap;\n  src: url("${fontUrl(base, input, asset.path)}") format("woff2");\n}\n`,
    )
    if (f.fallback && !done.has(f.fallback.family)) {
      done.add(f.fallback.family)
      const fb = f.fallback
      out.push(
        `@font-face {\n  font-family: "${fb.family}";\n  src: local("${fb.local}");\n  size-adjust: ${fb.sizeAdjust}%;\n  ascent-override: ${fb.ascentOverride}%;\n  descent-override: ${fb.descentOverride}%;\n  line-gap-override: ${fb.lineGapOverride}%;\n}\n`,
      )
    }
  }
  return out.join('\n')
}

/** Files the page should preload: the regular weight of each family, or the first one when there is none. */
export function fontPreloads(input: FontCssInput, options: { baseUrl?: string } = {}): string[] {
  const base = options.baseUrl ?? '/themes'
  const byFamily = new Map<string, ArtifactFont>()
  for (const f of input.fonts) {
    const current = byFamily.get(f.family)
    const better = f.weight === 400 && f.style === 'normal'
    if (!current || (better && !(current.weight === 400 && current.style === 'normal')))
      byFamily.set(f.family, f)
  }
  return [...byFamily.values()].flatMap((f) => {
    const asset = input.assets.find((a) => a.kind === 'font' && a.path === f.asset)
    return asset ? [fontUrl(base, input, asset.path)] : []
  })
}

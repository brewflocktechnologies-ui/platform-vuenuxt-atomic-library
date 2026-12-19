import type { ArtifactAsset, ArtifactFont, ArtifactIcon, ThemeManifest } from '../contract.js'
import { problem } from '../messages.js'
import type { PackageFiles, Problem } from '../types.js'
import { checkFont, fallbackFace, fallbackFor, type FontReader } from './font.js'
import { hashAsset } from './hash.js'
import { checkIconManifest } from './icons.js'
import { ASSET_LIMITS } from './limits.js'
import { cleanRaster, declaredType, sniffImage, type ImageKind } from './raster.js'
import { sanitizeSvg } from './svg.js'

export interface AssetsContext {
  /** Reads font names and metrics. Given in Node; without it only the font header is checked. */
  fontReader?: FontReader
  /** The font stacks the theme sets, to pick a fallback font of the right shape. */
  fontStacks?: { sans?: readonly string[]; mono?: readonly string[] }
}

export interface AssetsResult {
  problems: Problem[]
  assets: ArtifactAsset[]
  fonts: ArtifactFont[]
  icons: ArtifactIcon[]
  /** Icon ids the build must include, and nothing else. */
  iconsUsed: string[]
  /** What to store, by stored file name: cleaned images and the fonts as they came. */
  outputs: Record<string, Uint8Array>
}

const EXTENSION: Record<ImageKind, string> = {
  'image/svg+xml': 'svg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/x-icon': 'ico',
}

const bytesOf = (v: string | Uint8Array): Uint8Array =>
  typeof v === 'string' ? new TextEncoder().encode(v) : v

/**
 * Checks everything in a package that is not a token file: logos, favicon, fonts and icon choices. Each file is
 * judged by its bytes, never by its name. What comes out is cleaned and named by its hash, so changing one byte
 * changes the name, and through it the theme's revision.
 */
export function checkAssets(
  files: PackageFiles,
  manifest: ThemeManifest,
  context: AssetsContext = {},
): AssetsResult {
  const problems: Problem[] = []
  const assets: ArtifactAsset[] = []
  const fonts: ArtifactFont[] = []
  const outputs: Record<string, Uint8Array> = {}

  const store = (kind: ArtifactAsset['kind'], bytes: Uint8Array, ext: string): string => {
    const h = hashAsset(bytes)
    const stored = `${h.name}.${ext}`
    outputs[stored] = bytes
    if (!assets.some((a) => a.kind === kind && a.path === stored))
      assets.push({ kind, path: stored, hash: h.integrity, bytes: bytes.length })
    return stored
  }

  const image = (kind: 'logo' | 'logo-dark' | 'favicon', path: string | undefined) => {
    if (!path) return
    const raw = files[path]
    if (raw === undefined)
      return void problems.push(problem('file-missing', { file: path }, { path, file: path }))
    const bytes = bytesOf(raw)
    const limits = kind === 'favicon' ? ASSET_LIMITS.favicon : ASSET_LIMITS.logo
    if (bytes.length > limits.maxBytes)
      return void problems.push(
        problem(
          'file-too-large',
          { file: path, limit: `${limits.maxBytes / 1024} KB` },
          { path, file: path },
        ),
      )
    const sniffed = sniffImage(bytes)
    const declared = declaredType(path)
    if (!sniffed || sniffed !== declared)
      return void problems.push(
        problem(
          'image-type-mismatch',
          {
            reason: `the file is named as ${declared ?? 'an unknown type'} but its content is ${sniffed ?? 'not an image'}`,
          },
          { path, file: path },
        ),
      )
    if (
      !(limits.formats as readonly string[]).includes(
        sniffed === 'image/x-icon' && kind === 'favicon' ? 'image/x-icon' : sniffed,
      )
    )
      return void problems.push(
        problem(
          'image-type-mismatch',
          { reason: `a ${sniffed} file is not allowed for the ${kind}` },
          { path, file: path },
        ),
      )
    if (sniffed === 'image/svg+xml') {
      const result = sanitizeSvg(new TextDecoder().decode(bytes), path)
      problems.push(...result.problems)
      if (result.ok) store(kind, new TextEncoder().encode(result.svg), 'svg')
      return
    }
    const cleaned = cleanRaster(bytes, sniffed, path)
    problems.push(...cleaned.problems)
    if (cleaned.bytes.length) store(kind, cleaned.bytes, EXTENSION[sniffed])
  }

  image('logo', manifest.assets?.logo?.light)
  image('logo-dark', manifest.assets?.logo?.dark)
  image('favicon', manifest.assets?.favicon)

  const declared = manifest.assets?.fonts ?? []
  if (declared.length > ASSET_LIMITS.font.maxFiles)
    problems.push(
      problem(
        'asset-limit',
        { what: 'font files', max: ASSET_LIMITS.font.maxFiles },
        { path: 'assets.fonts' },
      ),
    )
  if (new Set(declared.map((f) => f.weight)).size > ASSET_LIMITS.font.maxWeights)
    problems.push(
      problem(
        'asset-limit',
        { what: 'font weights', max: ASSET_LIMITS.font.maxWeights },
        { path: 'assets.fonts' },
      ),
    )
  for (const font of declared.slice(0, ASSET_LIMITS.font.maxFiles)) {
    const raw = files[font.file]
    if (raw === undefined) {
      problems.push(
        problem('file-missing', { file: font.file }, { path: font.file, file: font.file }),
      )
      continue
    }
    const bytes = bytesOf(raw)
    const checked = checkFont(bytes, font, context.fontReader)
    problems.push(...checked.problems)
    if (checked.problems.some((p) => p.severity === 'error')) continue
    const stored = store('font', bytes, 'woff2')
    const stack = [...(context.fontStacks?.sans ?? []), ...(context.fontStacks?.mono ?? [])]
    const own = [context.fontStacks?.sans, context.fontStacks?.mono].find((s) =>
      s?.includes(font.family),
    )
    fonts.push({
      family: font.family,
      weight: font.weight,
      style: font.style,
      asset: stored,
      display: 'swap',
      ...(checked.info
        ? { fallback: fallbackFace(font.family, checked.info, fallbackFor(own ?? stack)) }
        : {}),
    })
  }

  const icons = checkIconManifest(manifest.assets?.icons)
  problems.push(...icons.problems)

  assets.sort((a, b) => (a.kind + a.path < b.kind + b.path ? -1 : 1))
  fonts.sort((a, b) => (a.family + a.weight + a.style < b.family + b.weight + b.style ? -1 : 1))
  return { problems, assets, fonts, icons: icons.accepted, iconsUsed: icons.used, outputs }
}

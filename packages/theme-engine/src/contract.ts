/**
 * The theme contract, version 1 (docs/rfc/theme-contract-v1.md). Three formats, each with its own version:
 *
 *   tenant package   what a tenant submits (manifest, DTCG token files, assets)
 *   canonical model  the platform's own vocabulary that tenant tokens are mapped to
 *   theme artefact   the immutable output of compiling, and the only thing a runtime reads
 */

export const CONTRACT = {
  /** `schema` value of a tenant's manifest.json. */
  package: 'theme-package/1',
  /** `schema` value of a compiled artefact. */
  artifact: 'theme-artifact/1',
  /** Version of the canonical model (the paths in schemas/canonical-required.json). */
  canonical: '1',
  /** The only token format accepted. A Community Group format, not a W3C Recommendation. */
  dtcg: '2025.10',
} as const

/** What a tenant may change. Stage A is the first release. Stage B is built and tested but off by policy. */
export const STAGES = ['a', 'b'] as const
export type Stage = (typeof STAGES)[number]

export const MODES = ['light', 'dark'] as const
export type Mode = (typeof MODES)[number]

export const DENSITIES = ['comfortable', 'compact'] as const
export type Density = (typeof DENSITIES)[number]

/** Where a theme is in its life. See docs/rfc/theme-contract-v1.md for who may move it. */
export const LIFECYCLE = [
  'draft',
  'parsed',
  'mapped',
  'policy-checked',
  'previewed',
  'approved',
  'published',
  'monitored',
  'deprecated',
] as const
export type LifecycleState = (typeof LIFECYCLE)[number]

export type FontLicence = 'owned' | 'open-licence' | 'licensed-to-tenant'

export interface ManifestFont {
  family: string
  file: string
  weight: number
  style: 'normal' | 'italic'
  licence: FontLicence
}

/** manifest.json of a tenant package. */
export interface ThemeManifest {
  schema: typeof CONTRACT.package
  tenantId: string
  name: string
  dtcg: typeof CONTRACT.dtcg
  tokens?: { base?: string; light?: string; dark?: string }
  /** canonical path -> alias into the tenant's own tokens, for tenants that name things differently. */
  mappings?: Record<string, string>
  density?: Density
  assets?: {
    logo?: { light?: string; dark?: string }
    favicon?: string
    fonts?: ManifestFont[]
    /** A fixed slot filled with an icon id from an allowed collection. */
    icons?: Array<{ slot: string; id: string }>
  }
}

/** A font file of the theme, with the fallback face that keeps the page from shifting while it loads. */
export interface ArtifactFont {
  family: string
  weight: number
  style: 'normal' | 'italic'
  /** `path` of the font in `assets`. */
  asset: string
  display: 'swap'
  fallback?: {
    family: string
    local: 'Arial' | 'Times New Roman' | 'Courier New'
    sizeAdjust: number
    ascentOverride: number
    descentOverride: number
    lineGapOverride: number
  }
}

/** An icon a tenant chose for a named slot. */
export interface ArtifactIcon {
  slot: string
  id: string
}

export interface ArtifactAsset {
  kind: 'logo' | 'logo-dark' | 'favicon' | 'font' | 'icon'
  /** The stored file name: the first 16 hex characters of the hash and an extension. */
  path: string
  /** `sha256-<base64>`, also valid as a Subresource Integrity value. */
  hash: string
  bytes: number
}

export interface ReportProblem {
  code: string
  message: string
  path?: string
}

export interface ThemeReport {
  /** Required canonical paths the tenant supplied. */
  mapped: string[]
  /** Required canonical paths filled from the Nuxt UI baseline. */
  defaulted: string[]
  /** Tenant tokens with no place in the canonical model. Kept under $extensions, never applied. */
  unknown: string[]
  warnings: ReportProblem[]
  /** Size of the tenant's stylesheet (variables only) after gzip, in bytes. Held under `CSS_GZIP_LIMIT`. */
  cssGzipBytes?: number
}

/** The most a tenant's stylesheet may weigh after gzip. Every page of the tenant loads it. */
export const CSS_GZIP_LIMIT = 12 * 1024

/** The immutable result of compiling a tenant package. */
export interface ThemeArtifact {
  schema: typeof CONTRACT.artifact
  tenantId: string
  name: string
  /** A hash of the content, 16 hex characters. Same input, same revision. */
  revision: string
  contract: typeof CONTRACT.canonical
  stage: Stage
  source: { hash: string; dtcg: typeof CONTRACT.dtcg }
  density: Density
  /** CSS custom properties: `shared` applies to both modes, then `light` or `dark`. */
  vars: {
    shared: Record<string, string>
    light: Record<string, string>
    dark: Record<string, string>
  }
  assets: ArtifactAsset[]
  /** Fonts the theme loads. Absent when the tenant uses only the approved list. */
  fonts?: ArtifactFont[]
  /** Icon choices. The build includes only these ids. */
  icons?: ArtifactIcon[]
  report: ThemeReport
}

/** The cache key a shared cache or a log line uses for a rendered page. */
export function cacheIdentity(
  artifact: Pick<ThemeArtifact, 'tenantId' | 'revision'>,
  mode: Mode,
  assetVersion: string,
): string {
  return `${artifact.tenantId}.${artifact.revision}.${mode}.${assetVersion}`
}

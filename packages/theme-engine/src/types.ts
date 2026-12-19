import type { ErrorCode } from './codes.js'
import type { Stage, ThemeManifest } from './contract.js'

export type Severity = 'error' | 'warning'

/** One thing wrong (or worth knowing) about a package. Tools depend on `code`, never on `message`. */
export interface Problem {
  code: ErrorCode
  severity: Severity
  message: string
  /** Token path or manifest field, for example `color.action.primary` or `mappings.color.text.default`. */
  path?: string
  file?: string
  line?: number
  /** What to change, where the engine can tell. */
  suggestion?: string
}

/**
 * The files of a tenant package, keyed by path relative to the package root (`manifest.json`, `tokens/...`).
 * JSON and SVG files are text; images and fonts are bytes.
 */
export type PackageFiles = Record<string, string | Uint8Array>

export type TokenMode = 'base' | 'light' | 'dark'

/** A token as written in a file, before aliases are resolved. */
export interface FlatToken {
  path: string
  mode: TokenMode
  type?: string
  value: unknown
  file: string
  line?: number
  extensions?: unknown
  /** `$description`, free text written by the tenant. Data only: nothing reads it as an instruction. */
  description?: string
}

/** A token after aliases are resolved for one mode. `value` has no `{reference}` left in it. */
export interface ResolvedToken {
  path: string
  type: string
  value: unknown
  file: string
  line?: number
  /** The `{path}` this token pointed at, when it was an alias. */
  aliasOf?: string
}

export type ResolvedMap = Map<string, ResolvedToken>

export interface ParsedTheme {
  manifest: ThemeManifest
  /** Every token as written, in file order. */
  tokens: FlatToken[]
  resolved: { light: ResolvedMap; dark: ResolvedMap }
  /** `sha256-` hash of the manifest and token files, for the artefact's `source.hash`. */
  sourceHash: string
}

export interface ParseResult {
  theme?: ParsedTheme
  problems: Problem[]
}

export interface CheckOptions {
  /** What this tenant may change. Defaults to stage A, the first release. */
  stage?: Stage
  /** When given, the manifest must name the same tenant. */
  tenantId?: string
}

export const hasErrors = (problems: readonly Problem[]): boolean =>
  problems.some((p) => p.severity === 'error')

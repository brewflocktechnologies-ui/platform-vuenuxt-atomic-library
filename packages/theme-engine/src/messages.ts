import type { ErrorCode } from './codes.js'
import type { Problem, Severity } from './types.js'

/**
 * Every text the engine shows. Plain, calm, sentence case, no exclamation marks (the same rules as the kit's
 * messages.ts). A test checks the rules. Each message says what is wrong and, where it can, what to change.
 */
export interface Params {
  [key: string]: string | number
}

type Text = (p: Params) => string

const TEXT: Partial<Record<ErrorCode, Text>> = {
  'manifest-invalid': (p) => `The manifest is not valid: ${p.reason}.`,
  'file-missing': (p) => `The file ${p.file} is named in the manifest but is not in the package.`,
  'file-too-large': (p) => `The file ${p.file} is larger than the ${p.limit} limit.`,
  'json-invalid': (p) => `The file ${p.file} is not valid JSON: ${p.reason}.`,
  'dtcg-version-unsupported': (p) =>
    `Token format ${p.found} is not supported. Use the DTCG ${p.expected} format.`,
  'nesting-too-deep': (p) => `The tokens at ${p.path} are nested more than ${p.limit} levels deep.`,
  'token-type-unknown': (p) =>
    p.type
      ? `The token type "${p.type}" at ${p.path} is not a DTCG type.`
      : `The token at ${p.path} has no type. Add a $type to the token or to a group above it.`,
  'token-value-invalid': (p) => `The value at ${p.path} is not a valid ${p.type}: ${p.reason}.`,
  'color-hex-string': (p) =>
    `The colour at ${p.path} is a hex string. It was read, but use the DTCG colour object (colorSpace, components) instead.`,
  'token-unused': (p) => `The token ${p.path} is not part of the theme contract and was ignored.`,
  'alias-missing': (p) => `The token ${p.path} points at {${p.target}}, which does not exist.`,
  'alias-cycle': (p) => `These tokens point at each other in a circle: ${p.chain}.`,
  'required-token-invalid': (p) => `The required token ${p.path} is not usable: ${p.reason}.`,
  'policy-stage': (p) => `This tenant may not change ${p.what}. Remove ${p.path}.`,
  'radius-out-of-range': (p) =>
    `The corner radius ${p.value} is outside the allowed range of 0 to ${p.max}px.`,
  'contrast-too-low': (p) =>
    `${p.use} has a contrast of ${p.ratio}:1 in ${p.mode} mode. It needs at least ${p.needed}:1.`,
  'palette-not-monotonic': (p) =>
    `The colour scale at ${p.path} is not ordered from light to dark. Check ${p.shades}.`,
  'palette-out-of-gamut': (p) =>
    `The colour scale at ${p.path} has colours that a screen cannot show (${p.shades}). They will be shown as the nearest colour.`,
  'hue-too-close': (p) =>
    `The primary colour is too close in hue to ${p.names}. Colour is the only difference between a brand action and ${p.names}, so choose a hue at least ${p.degrees} degrees away.`,
  'font-family-not-approved': (p) =>
    `The font family "${p.family}" at ${p.path} is not on the approved list. Upload the font file with its licence, or choose an approved family.`,
}

/** Codes that are worth knowing but do not stop a theme. */
const WARNINGS: ReadonlySet<ErrorCode> = new Set([
  'color-hex-string',
  'token-unused',
  'palette-out-of-gamut',
])

export const severityOf = (code: ErrorCode): Severity => (WARNINGS.has(code) ? 'warning' : 'error')

/** The message for a code, with its parameters filled in. */
export function describe(code: ErrorCode, params: Params = {}): string {
  const text = TEXT[code]
  return text ? text(params) : `Problem found (${code}).`
}

/** Builds a problem. `extra` carries the location and suggestion. */
export function problem(
  code: ErrorCode,
  params: Params = {},
  extra: Partial<Pick<Problem, 'path' | 'file' | 'line' | 'suggestion'>> = {},
): Problem {
  return { code, severity: severityOf(code), message: describe(code, params), ...extra }
}

/** Codes that have a message, for the tone test. */
export const MESSAGE_CODES = Object.keys(TEXT) as ErrorCode[]

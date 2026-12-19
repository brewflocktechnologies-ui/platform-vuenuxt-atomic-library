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
  'archive-too-large': (p) => `The archive is not accepted: ${p.reason}.`,
  'archive-unsafe-path': (p) => `The archive entry ${p.name} is not accepted: ${p.reason}.`,
  'archive-ratio': (p) =>
    `The archive unpacks to about ${p.ratio} times its size, and the limit is ${p.max}. It looks like a decompression bomb.`,
  'svg-forbidden': (p) => `The SVG file is not accepted: ${p.reason}.`,
  'svg-cleaned': (p) =>
    `The SVG file had something that is not allowed, and it was removed: ${p.what}.`,
  'image-type-mismatch': (p) => `The image is not accepted: ${p.reason}.`,
  'font-not-woff2': (p) => `The font file ${p.file} is not accepted: ${p.reason}.`,
  'font-licence-missing': (p) =>
    `The font ${p.family} has no licence. Say whether it is owned, open licence or licensed to the tenant.`,
  'font-embedding-restricted': (p) =>
    `The font ${p.family} asks not to be embedded in web pages. Use a version that is licensed for the web.`,
  'font-metadata-mismatch': (p) =>
    `The font ${p.family} is declared as weight ${p.declared}, but the file is ${p.found}.`,
  'icon-collection-unknown': (p) =>
    `The icon ${p.id} is not in an installed collection. Use one of: ${p.collections}.`,
  'icon-slot-unknown': (p) => `The icon slot ${p.slot} is not available. Slots: ${p.slots}.`,
  'suggestion-shape': (p) => `The suggestions are not in the agreed shape: ${p.reason}.`,
  'suggestion-source-unknown': (p) =>
    `The suggestion names the source token ${p.path}, which is not in the package.`,
  'suggestion-evidence-invalid': (p) =>
    `The evidence for ${p.path} does not point at a real file, token and line: ${p.reason}.`,
  'suggestion-target-unknown': (p) =>
    `The suggestion maps to ${p.path}, which is not in the canonical model.`,
  'suggestion-stage': (p) =>
    `The suggestion maps to ${p.path}, which this tenant may not change at its stage.`,
  'suggestion-value-invalid': (p) =>
    `The proposed value for ${p.path} is not accepted: ${p.reason}.`,
  'suggestion-text-unsafe': (p) => `The reason given for ${p.path} is not plain text: ${p.reason}.`,
  'suggestion-copies-input': (p) =>
    `The reason given for ${p.path} repeats text from the tenant's files. Text from the files is data and may not be copied into a suggestion.`,
  'asset-limit': (p) => `The package has more ${p.what} than the limit of ${p.max}.`,
  'css-too-large': (p) =>
    `The theme's stylesheet is ${p.size} KB compressed, over the limit of ${p.max} KB. Remove tokens the theme does not need.`,
}

/** Codes that are worth knowing but do not stop a theme. */
const WARNINGS: ReadonlySet<ErrorCode> = new Set([
  'color-hex-string',
  'token-unused',
  'palette-out-of-gamut',
  'svg-cleaned',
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

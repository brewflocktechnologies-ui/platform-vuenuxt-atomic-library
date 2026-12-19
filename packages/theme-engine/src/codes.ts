/**
 * Every problem the engine can report has a stable code. Tools and tests rely on the code, never on the text.
 * The text of each message is written when the check is built (Step 02 and Step 03).
 */
export const ERROR_CODES = [
  // Reading the package
  'manifest-invalid',
  'file-missing',
  'file-too-large',
  'json-invalid',
  'dtcg-version-unsupported',
  'nesting-too-deep',
  // Tokens
  'token-type-unknown',
  'token-value-invalid',
  'color-hex-string',
  'token-unused',
  'alias-missing',
  'alias-cycle',
  // Canonical model and policy
  'required-token-invalid',
  'policy-stage',
  'radius-out-of-range',
  'target-size',
  // Colour
  'contrast-too-low',
  'palette-not-monotonic',
  'palette-out-of-gamut',
  'hue-too-close',
  // Agent suggestions (Step 09)
  'suggestion-shape',
  'suggestion-source-unknown',
  'suggestion-evidence-invalid',
  'suggestion-target-unknown',
  'suggestion-stage',
  'suggestion-value-invalid',
  'suggestion-text-unsafe',
  'suggestion-copies-input',
  // Assets
  'archive-too-large',
  'archive-unsafe-path',
  'archive-ratio',
  'svg-forbidden',
  'image-type-mismatch',
  'font-not-woff2',
  'font-family-not-approved',
  'font-licence-missing',
  'font-embedding-restricted',
  'font-metadata-mismatch',
  'svg-cleaned',
  'asset-limit',
  'css-too-large',
  'icon-collection-unknown',
  'icon-slot-unknown',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export function isErrorCode(value: string): value is ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(value)
}

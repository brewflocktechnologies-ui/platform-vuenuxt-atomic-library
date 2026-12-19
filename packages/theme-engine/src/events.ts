import { sha256Hex } from './sha256.js'

/**
 * The events the theme pipeline emits, named like OpenTelemetry signals. They carry only what an operator needs
 * to see how themes behave: a salted hash in place of the tenant, the revision, the kit version, the outcome and
 * a duration. They never carry token values, asset contents, form data, URLs or anything about a person.
 */
export const THEME_EVENT_NAMES = [
  'theme.published',
  'theme.resolved',
  'theme.cache_hit',
  'theme.cache_miss',
  'theme.degraded',
  'theme.error',
  'theme.rollback',
  'theme.resolve_duration_ms',
] as const
export type ThemeEventName = (typeof THEME_EVENT_NAMES)[number]

/** What a request ended up with. */
export type ThemeOutcome = 'current' | 'last-known-good' | 'baseline' | 'error'

/** Why a theme was not used, as a code: never free text, which could carry a path or a message from a store. */
export const THEME_REASON_CODES = [
  'no-tenant',
  'no-revision',
  'not-found',
  'invalid',
  'store-failed',
] as const
export type ThemeReasonCode = (typeof THEME_REASON_CODES)[number]

export interface ThemeEvent {
  name: ThemeEventName
  /** `sha256(salt:tenantId)`, shortened. Stable for one salt, and not reversible without it. */
  tenant: string
  /** The artefact revision (16 hex characters) or `baseline`. */
  revision?: string
  kitVersion?: string
  outcome?: ThemeOutcome
  reason?: ThemeReasonCode
  /** Whole milliseconds. */
  durationMs?: number
}

/** A pseudonym for a tenant in telemetry. Use one secret salt for the whole service. */
export const hashTenant = (tenantId: string, salt: string): string =>
  sha256Hex(`${salt}:${tenantId}`).slice(0, 12)

const PRIVACY: Array<[RegExp, string]> = [
  [/#[0-9a-f]{3,8}\b/i, 'a hex colour'],
  [/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/i, 'a colour function'],
  [/https?:\/\/[^\s"']*\?/i, 'a URL with a query string'],
  [/[?&][\w-]+=/, 'a query string'],
  [/[^\s@"']+@[^\s@"']+\.[a-z]{2,}/i, 'an email address'],
]

/** What is wrong with an event's privacy, if anything. Looks at the whole serialised event. */
export function privacyProblem(event: unknown): string | undefined {
  const text = JSON.stringify(event)
  for (const [pattern, what] of PRIVACY) if (pattern.test(text)) return `the event contains ${what}`
  return undefined
}

const REVISION = /^(?:[0-9a-f]{16}|baseline)$/
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/

export interface ThemeEventFields {
  tenantId: string
  salt: string
  revision?: string
  kitVersion?: string
  outcome?: ThemeOutcome
  reason?: ThemeReasonCode
  durationMs?: number
}

/**
 * Builds an event. Only the fields above can be set, each is checked, and the finished event is checked for
 * anything private. It throws rather than emit something it should not.
 */
export function makeThemeEvent(name: ThemeEventName, f: ThemeEventFields): ThemeEvent {
  if (!THEME_EVENT_NAMES.includes(name)) throw new Error(`Unknown theme event: ${name}`)
  if (f.revision !== undefined && !REVISION.test(f.revision))
    throw new Error('A theme event revision is 16 hex characters or "baseline"')
  if (f.kitVersion !== undefined && !VERSION.test(f.kitVersion))
    throw new Error('A theme event kit version is a version number')
  if (f.reason !== undefined && !THEME_REASON_CODES.includes(f.reason))
    throw new Error('A theme event reason is one of the codes')
  if (f.durationMs !== undefined && !(Number.isFinite(f.durationMs) && f.durationMs >= 0))
    throw new Error('A theme event duration is a number of milliseconds')
  const event: ThemeEvent = {
    name,
    tenant: hashTenant(f.tenantId, f.salt),
    ...(f.revision !== undefined && { revision: f.revision }),
    ...(f.kitVersion !== undefined && { kitVersion: f.kitVersion }),
    ...(f.outcome !== undefined && { outcome: f.outcome }),
    ...(f.reason !== undefined && { reason: f.reason }),
    ...(f.durationMs !== undefined && { durationMs: Math.round(f.durationMs) }),
  }
  const problem = privacyProblem(event)
  if (problem) throw new Error(`Refusing to emit a theme event: ${problem}`)
  return event
}

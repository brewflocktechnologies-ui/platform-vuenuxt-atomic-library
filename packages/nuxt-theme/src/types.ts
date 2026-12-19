import type {
  ThemeArtifact,
  ThemeEvent,
  ThemeReasonCode,
} from '@brewflocktechnologies-ui/theme-engine'

/** The revision a tenant currently uses. */
export interface ThemePointer {
  revision: string
}

/**
 * Where a tenant's themes are kept. Artefacts are immutable and found by revision, so an implementation may cache
 * them for ever. The pointer is the only thing that changes. Return null for "not found". A thrown error is
 * treated as "unavailable" and sends the request down the fallback chain.
 */
export interface ThemeSource {
  getPointer(tenantId: string): Promise<ThemePointer | null>
  getArtifact(tenantId: string, revision: string): Promise<unknown | null>
  /** The revision that last served without a problem. The fallback when the current one cannot be used. */
  getLastKnownGood?(tenantId: string): Promise<ThemePointer | null>
  /** The bytes of a stored file (logo, favicon, font) listed in the artefact. */
  getAsset?(tenantId: string, revision: string, path: string): Promise<Uint8Array | null>
}

export interface DegradedInfo {
  tenantId: string
  /** What the request was served with instead. */
  servedWith: 'last-known-good' | 'baseline'
  /** In plain words, for a log line. */
  reason: string
  /** The same reason as a code, which is safe to put in telemetry. */
  code: ThemeReasonCode
}

/** What an app gives the module: who the tenant is, where its themes are, and what to do when one fails. */
export interface ThemeHooks {
  /**
   * The tenant of this request, from a trusted place only: the host name through the app's own directory, or an
   * authenticated session. Never a query string, and never a header the browser can set. Null means no tenant.
   */
  resolveTenant(event: unknown): string | null | Promise<string | null>
  themeSource: ThemeSource
  /** Called once for each request that was served from the fallback chain. */
  onDegraded?(info: DegradedInfo): void
  /**
   * Receives the theme events (see `docs/observability.md`): a salted hash for the tenant, the revision, the outcome
   * and a duration, and nothing else. Send them to your logs or metrics. An error thrown here is ignored, so telemetry
   * can never break a page.
   */
  onThemeEvent?(event: ThemeEvent): void
}

export type ThemeMode = 'light' | 'dark'

/** Where the theme of a request came from. */
export type ThemeOrigin = 'current' | 'last-known-good' | 'baseline'

/** The theme chosen for one request. Created for each request and never kept. */
export interface RequestTheme {
  tenantId: string | null
  artifact: ThemeArtifact | null
  origin: ThemeOrigin
  /** Why the current revision was not used, when `origin` is not `current` for a tenant. */
  degradedReason?: string
  /** The reason as a code, for telemetry. */
  degradedCode?: ThemeReasonCode
  mode: ThemeMode
  density: 'comfortable' | 'compact'
  /** `<tenantId>.<revision>.<mode>.<assetVersion>`: what a shared cache must key on. */
  themeKey: string
  /** A per-request nonce for inline scripts and styles, when the app asked for one. */
  nonce?: string
}

/** The part of a request theme that goes to the browser. */
export interface PublicTheme {
  tenantId: string | null
  /** The tenant's display name. Text from a tenant: the page must escape it, as Vue does. */
  name: string | null
  revision: string | null
  mode: ThemeMode
  density: 'comfortable' | 'compact'
  origin: ThemeOrigin
  /** Enough of the artefact for the kit's theme state: variables and density. */
  artifact: {
    tenantId: string
    revision: string
    density: 'comfortable' | 'compact'
    vars: ThemeArtifact['vars']
  } | null
  /** Stylesheet and its integrity. */
  css: { href: string; integrity: string } | null
  assets: { logo?: string; logoDark?: string; favicon?: string }
  preloads: string[]
}

export interface ThemeRuntimeConfig {
  modeCookie: string
  assetsBase: string
  cspNonce: boolean
  csp: string
  /** Secret that makes the tenant hash in telemetry events. Empty means a new random one for each process. */
  eventSalt: string
  kitVersion?: string
  /** How long one read from the theme store may take, in milliseconds, before the request uses the fallback. */
  readTimeoutMs?: number
  /** The web-vitals helper is on: the server then makes the tenant hash the browser sends along. */
  vitals?: boolean
}

import { hashTenant, makeThemeEvent } from '@brewflocktechnologies-ui/theme-engine'
import type { ThemeEventFields, ThemeEventName } from '@brewflocktechnologies-ui/theme-engine'
import type { RequestTheme, ThemeHooks, ThemeRuntimeConfig } from '../types.js'

/** A random salt for this process, used when the app sets none. Hashes then differ between processes. */
const processSalt = (() => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
})()

/** The pseudonym used for a tenant in events and in the web-vitals helper. */
export const tenantHash = (
  config: Pick<ThemeRuntimeConfig, 'eventSalt'>,
  tenantId: string,
): string => hashTenant(tenantId, config.eventSalt || processSalt)

type Fields = Omit<ThemeEventFields, 'tenantId' | 'salt' | 'kitVersion'>

/**
 * Sends one event to the app's `onThemeEvent`, if it has one. The event is built and checked by the engine, and
 * anything that goes wrong (a bad value, a throwing receiver) is dropped: telemetry must not break a request.
 */
export function emitThemeEvent(
  hooks: ThemeHooks,
  config: Pick<ThemeRuntimeConfig, 'eventSalt' | 'kitVersion'>,
  name: ThemeEventName,
  tenantId: string | null,
  fields: Fields = {},
): void {
  if (!hooks.onThemeEvent || !tenantId) return
  try {
    hooks.onThemeEvent(
      makeThemeEvent(name, {
        ...fields,
        tenantId,
        salt: config.eventSalt || processSalt,
        ...(config.kitVersion && { kitVersion: config.kitVersion }),
      }),
    )
  } catch {
    /* never let telemetry break a page */
  }
}

/** The events for one resolved request: how it resolved, how long it took, and why it fell back. */
export function emitResolveEvents(
  hooks: ThemeHooks,
  config: Pick<ThemeRuntimeConfig, 'eventSalt' | 'kitVersion'>,
  theme: Omit<RequestTheme, 'nonce'>,
  durationMs: number,
): void {
  const revision = theme.artifact?.revision ?? 'baseline'
  const base = { revision, outcome: theme.origin } as const
  emitThemeEvent(hooks, config, 'theme.resolved', theme.tenantId, { ...base, durationMs })
  emitThemeEvent(hooks, config, 'theme.resolve_duration_ms', theme.tenantId, {
    ...base,
    durationMs,
  })
  if (theme.origin === 'current') return
  const reason = theme.degradedCode
  emitThemeEvent(hooks, config, 'theme.degraded', theme.tenantId, {
    ...base,
    ...(reason && { reason }),
  })
  if (reason === 'store-failed' || reason === 'invalid')
    emitThemeEvent(hooks, config, 'theme.error', theme.tenantId, { ...base, reason })
}
